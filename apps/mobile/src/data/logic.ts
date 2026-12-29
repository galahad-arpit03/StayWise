/**
 * Pure rules over the data. Nothing here touches React, so the same functions can move to the backend later.
 */
import {
  addMonths,
  daysBetween,
  daysInMonth,
  daysStayedInMonth,
  formatMonth,
  monthKey,
  partMonthRent,
  toISODate,
  type ISODate,
  type Paise,
} from '@staywise/shared';

import type { Bed, BedStatus, DB, Due, DueStatus, ID, Payment, PG, Stay } from './types';

export const today = (): ISODate => toISODate(new Date());

let idCounter = 0;
export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(idCounter++).toString(36)}`;

/* ---------- Dues ---------- */

export function dueStatus(d: Due, on: ISODate = today()): DueStatus {
  if (d.waived) return 'waived';
  if (d.paid >= d.amount) return 'paid';
  if (on > d.dueDate) return 'late';
  if (d.paid > 0) return 'part';
  return 'pending';
}

export const dueBalance = (d: Due) => (d.waived ? 0 : Math.max(d.amount - d.paid, 0));

export function dueDateFor(month: string, pg: PG): ISODate {
  const [y, m] = month.split('-').map(Number);
  const day = Math.min(pg.dueDay, daysInMonth(y, m));
  return `${month}-${String(day).padStart(2, '0')}`;
}

/** The rent due for one stay in one month, or null if the stay does not cover that month. */
export function rentDueFor(stay: Stay, pg: PG, month: string): Due | null {
  const days = daysStayedInMonth(month, stay.from, stay.status === 'closed' ? stay.to : undefined);
  if (days <= 0) return null;
  const [y, m] = month.split('-').map(Number);
  const amount = partMonthRent(stay.rent, days, daysInMonth(y, m));
  const isPart = amount !== stay.rent;
  return {
    id: `due_${stay.id}_${month}`,
    stayId: stay.id,
    tenantId: stay.tenantId,
    pgId: stay.pgId,
    kind: 'rent',
    month,
    label: `Rent, ${formatMonth(month)}${isPart ? ` (${days} days)` : ''}`,
    amount,
    paid: 0,
    // A tenant joining after the due day pays on the joining day.
    dueDate: stay.from > dueDateFor(month, pg) ? stay.from : dueDateFor(month, pg),
  };
}

/**
 * Creates rent dues for every active stay up to the given month.
 * Safe to run twice: a stay never gets two dues for the same month.
 */
export function generateRentDues(db: DB, upTo: string = monthKey(today())): Due[] {
  const existing = new Set(db.dues.map((d) => d.id));
  const created: Due[] = [];
  for (const stay of db.stays) {
    if (stay.status === 'reserved' || stay.status === 'closed') continue;
    const pg = db.pgs.find((p) => p.id === stay.pgId)!;
    // Continue after the latest month already billed; a new stay starts from its first month.
    const billed = db.dues.filter((d) => d.stayId === stay.id && d.kind === 'rent').map((d) => d.month).sort();
    let month = billed.length ? monthKey(addMonths(`${billed[billed.length - 1]}-01`, 1)) : monthKey(stay.from);
    while (month <= upTo) {
      const due = rentDueFor(stay, pg, month);
      if (due && !existing.has(due.id)) created.push(due);
      month = monthKey(addMonths(`${month}-01`, 1));
    }
  }
  return created;
}

/**
 * Applies a payment to dues, oldest first (section 9.3). Returns allocations and any credit left over.
 */
export function allocate(dues: Due[], amount: Paise, preferDueId?: ID) {
  const open = dues
    .filter((d) => dueBalance(d) > 0)
    .sort((a, b) => (a.id === preferDueId ? -1 : b.id === preferDueId ? 1 : a.dueDate.localeCompare(b.dueDate)));
  let left = amount;
  const allocations: { dueId: ID; amount: Paise }[] = [];
  for (const d of open) {
    if (left <= 0) break;
    const take = Math.min(left, dueBalance(d));
    allocations.push({ dueId: d.id, amount: take });
    left -= take;
  }
  return { allocations, credit: left };
}

const unallocated = (p: Payment) => (p.status === 'confirmed' ? Math.max(p.amount - p.allocations.reduce((s, a) => s + a.amount, 0), 0) : 0);

/** Money a tenant paid beyond their dues. Credit already returned at move-out is not counted again. */
export function creditForStay(db: DB, stay: Stay): Paise {
  const extra = db.payments.filter((p) => p.stayId === stay.id).reduce((s, p) => s + unallocated(p), 0);
  return Math.max(extra - (stay.settlement?.credit ?? 0), 0);
}

/** Uses advance credit to pay open dues. Run this whenever new dues are added. */
export function applyCredit(db: DB) {
  for (const p of db.payments) {
    const left = unallocated(p);
    if (left <= 0 || db.stays.find((s) => s.id === p.stayId)?.status === 'closed') continue;
    const { allocations } = allocate(db.dues.filter((d) => d.stayId === p.stayId), left);
    for (const a of allocations) {
      db.dues.find((d) => d.id === a.dueId)!.paid += a.amount;
      p.allocations.push(a);
    }
  }
}

export function nextReceiptNo(db: DB, pg: PG): { receiptNo: string; counter: number } {
  const counter = (db.receiptCounters[pg.id] ?? 0) + 1;
  return { receiptNo: `${pg.code}-${String(counter).padStart(4, '0')}`, counter };
}

/* ---------- Beds ---------- */

/** Bed status always comes from stays, so the bed map cannot disagree with the tenant list (section 8.2). */
export function bedStatus(bed: Bed, stays: Stay[]): BedStatus {
  const stay = stays.find((s) => s.bedId === bed.id && s.status !== 'closed');
  if (stay?.status === 'notice') return 'notice';
  if (stay?.status === 'active') return 'occupied';
  if (stay?.status === 'reserved') return 'reserved';
  if (bed.blocked) return 'blocked';
  return 'vacant';
}

export const currentStayForBed = (bedId: ID, stays: Stay[]) => stays.find((s) => s.bedId === bedId && s.status !== 'closed');

export function vacantDays(bed: Bed, on: ISODate = today()) {
  return bed.vacantSince ? Math.max(daysBetween(bed.vacantSince, on), 0) : 0;
}

/* ---------- Notice ---------- */

export function noticeCheck(stay: Stay, pg: PG, leaving: ISODate, on: ISODate = today()) {
  const days = daysBetween(on, leaving);
  return { days, meetsNotice: days >= pg.noticeDays, required: pg.noticeDays };
}

/* ---------- Money summaries ---------- */

export function sumPaid(payments: Payment[]) {
  return payments.filter((p) => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0);
}
