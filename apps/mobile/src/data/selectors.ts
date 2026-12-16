import { cashWithManager, monthKey, type Paise } from '@staywise/shared';

import { bedStatus, currentStayForBed, dueBalance, dueStatus, today, vacantDays } from './logic';
import type { Bed, BedStatus, DB, Due, DueStatus, ID, PG, Room, Stay, Tenant } from './types';

export interface BedView {
  bed: Bed;
  room: Room;
  pg: PG;
  status: BedStatus;
  stay?: Stay;
  tenant?: Tenant;
  vacantDays: number;
}

export function bedViews(db: DB, pgIds: ID[]): BedView[] {
  return db.beds
    .filter((b) => pgIds.includes(b.pgId))
    .map((bed) => {
      const stay = currentStayForBed(bed.id, db.stays);
      return {
        bed,
        room: db.rooms.find((r) => r.id === bed.roomId)!,
        pg: db.pgs.find((p) => p.id === bed.pgId)!,
        status: bedStatus(bed, db.stays),
        stay,
        tenant: stay ? db.tenants.find((t) => t.id === stay.tenantId) : undefined,
        vacantDays: vacantDays(bed),
      };
    });
}

export function occupancy(views: BedView[]) {
  const count = (s: BedStatus) => views.filter((v) => v.status === s).length;
  const total = views.length;
  const occupied = count('occupied') + count('notice');
  const rentable = total - count('blocked');
  return {
    total,
    occupied,
    vacant: count('vacant'),
    reserved: count('reserved'),
    notice: count('notice'),
    blocked: count('blocked'),
    rate: rentable ? occupied / rentable : 0,
  };
}

export interface TenantRow {
  tenant: Tenant;
  stay: Stay;
  bed: Bed;
  room: Room;
  pg: PG;
  balance: Paise;
  worst: DueStatus | 'clear';
}

const severity: Record<DueStatus | 'clear', number> = { late: 4, part: 3, pending: 2, clear: 1, paid: 0, waived: 0 };

export function tenantRows(db: DB, pgIds: ID[]): TenantRow[] {
  const now = today();
  return db.stays
    .filter((s) => pgIds.includes(s.pgId))
    .map((stay) => {
      const dues = db.dues.filter((d) => d.stayId === stay.id);
      const open = dues.filter((d) => dueBalance(d) > 0);
      const worst = open.reduce<DueStatus | 'clear'>((w, d) => {
        const st = dueStatus(d, now);
        return severity[st] > severity[w] ? st : w;
      }, 'clear');
      const bed = db.beds.find((b) => b.id === stay.bedId)!;
      return {
        tenant: db.tenants.find((t) => t.id === stay.tenantId)!,
        stay,
        bed,
        room: db.rooms.find((r) => r.id === bed.roomId)!,
        pg: db.pgs.find((p) => p.id === stay.pgId)!,
        balance: open.reduce((s, d) => s + dueBalance(d), 0),
        worst,
      };
    });
}

export function moneySummary(db: DB, pgIds: ID[], month = monthKey(today())) {
  const now = today();
  const inScope = <T extends { pgId: ID }>(x: T) => pgIds.includes(x.pgId);
  const monthRent = db.dues.filter((d) => inScope(d) && d.kind === 'rent' && d.month === month);
  const expected = monthRent.filter((d) => !d.waived).reduce((s, d) => s + d.amount, 0);
  const collected = monthRent.reduce((s, d) => s + d.paid, 0);
  const openDues = db.dues.filter((d) => inScope(d) && dueBalance(d) > 0);
  const lateDues = openDues.filter((d) => dueStatus(d, now) === 'late');
  const submitted = db.payments.filter((p) => inScope(p) && p.status === 'submitted');
  const activeStays = db.stays.filter((s) => inScope(s) && (s.status === 'active' || s.status === 'notice'));
  const unpaidDeposits = db.dues.filter((d) => inScope(d) && d.kind === 'deposit').reduce((s, d) => s + dueBalance(d), 0);
  const depositsHeld = activeStays.reduce((s, x) => s + x.deposit, 0) - unpaidDeposits;
  return {
    expected,
    collected,
    pending: Math.max(expected - collected, 0),
    rate: expected ? collected / expected : 0,
    outstanding: openDues.reduce((s, d) => s + dueBalance(d), 0),
    lateAmount: lateDues.reduce((s, d) => s + dueBalance(d), 0),
    lateTenants: new Set(lateDues.map((d) => d.tenantId)).size,
    submitted,
    submittedAmount: submitted.reduce((s, p) => s + p.amount, 0),
    depositsHeld,
  };
}

/** Cash each manager still holds, per PG (section 9.4). */
export function cashPositions(db: DB, pgIds: ID[]) {
  const rows: { pg: PG; managerId: ID; managerName: string; collected: Paise; handedOver: Paise; pendingHandover: Paise; holding: Paise }[] = [];
  for (const pg of db.pgs.filter((p) => pgIds.includes(p.id))) {
    const managers = new Set(
      db.payments.filter((p) => p.pgId === pg.id && p.mode === 'cash' && p.status === 'confirmed' && p.by).map((p) => p.by!),
    );
    for (const managerId of managers) {
      const collected = db.payments
        .filter((p) => p.pgId === pg.id && p.mode === 'cash' && p.status === 'confirmed' && p.by === managerId)
        .reduce((s, p) => s + p.amount, 0);
      const hs = db.handovers.filter((h) => h.pgId === pg.id && h.managerId === managerId);
      const handedOver = hs.filter((h) => h.status === 'confirmed').reduce((s, h) => s + h.amount, 0);
      const pendingHandover = hs.filter((h) => h.status === 'recorded').reduce((s, h) => s + h.amount, 0);
      rows.push({
        pg,
        managerId,
        managerName: db.users.find((u) => u.id === managerId)?.name ?? 'Manager',
        collected,
        handedOver,
        pendingHandover,
        holding: cashWithManager({ collected, handedOver }),
      });
    }
  }
  return rows;
}

export function duesForStay(db: DB, stayId: ID): Due[] {
  return db.dues.filter((d) => d.stayId === stayId).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
}

export function bedLabel(room: Room, bed: Bed) {
  return `Room ${room.number} · Bed ${bed.label}`;
}

export function tenantStay(db: DB, tenantId: ID) {
  return (
    db.stays.find((s) => s.tenantId === tenantId && s.status !== 'closed') ??
    [...db.stays.filter((s) => s.tenantId === tenantId)].sort((a, b) => b.from.localeCompare(a.from))[0]
  );
}
