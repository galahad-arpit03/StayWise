import { addDays, monthKey, rupees, settle, type ISODate, type Paise } from '@staywise/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { allocate, applyCredit, creditForStay, generateRentDues, newId, nextReceiptNo, rentDueFor, today } from './logic';
import { createSeed } from './seed';
import { cashPositions } from './selectors';
import type {
  AppNotification,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  DB,
  DocKind,
  ID,
  Payment,
  PaymentMode,
  PG,
  RoomType,
  Session,
  SessionRole,
  SettlementLine,
  Stay,
  User,
} from './types';

type Mutator = (db: DB) => void;

interface Store {
  db: DB;
  session: Session | null;
  login: (userId: ID) => void;
  logout: () => void;
  switchContext: (role: SessionRole, pgId: ID | 'all') => void;
  reset: () => void;
  actions: ReturnType<typeof makeActions>;
}

const StoreContext = createContext<Store | null>(null);

const clone = (db: DB): DB => JSON.parse(JSON.stringify(db));

/* On the web, keep the sample data and session in localStorage so a refresh does not lose them. */
const STORAGE_KEY = 'staywise.v1';
const storage = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined' ? window.localStorage : null;

function freshDb(): DB {
  const seed = createSeed();
  seed.dues.push(...generateRentDues(seed));
  return seed;
}

function loadSaved(): { db: DB; session: Session | null } | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { db: DB; session: Session | null; day: string };
    // Sample data is relative to today, so start fresh on a new day.
    return saved.day === today() ? saved : null;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(loadSaved);
  const [db, setDb] = useState<DB>(() => saved?.db ?? freshDb());
  const [session, setSession] = useState<Session | null>(saved?.session ?? null);

  useEffect(() => {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ db, session, day: today() }));
  }, [db, session]);
  const dbRef = useRef(db);
  dbRef.current = db;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const update = useCallback((fn: Mutator) => {
    setDb((prev) => {
      const next = clone(prev);
      fn(next);
      return next;
    });
  }, []);

  const login = useCallback(
    (userId: ID) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) return;
      const first = user.assignments[0];
      setSession({ userId, role: first.role, pgId: first.role === 'owner' && first.pgIds.length > 1 ? 'all' : first.pgIds[0] });
    },
    [db.users],
  );

  const value = useMemo<Store>(
    () => ({
      db,
      session,
      login,
      logout: () => setSession(null),
      switchContext: (role, pgId) => setSession((s) => (s ? { ...s, role, pgId } : s)),
      reset: () => setDb(freshDb()),
      actions: makeActions(update, () => sessionRef.current, () => dbRef.current),
    }),
    [db, session, login, update],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

/** The signed-in user, their current role, and the PGs they are looking at. */
export function useSessionInfo() {
  const { db, session } = useStore();
  return useMemo(() => {
    if (!session) return null;
    const user = db.users.find((u) => u.id === session.userId)!;
    const assignment = user.assignments.find((a) => a.role === session.role)!;
    const pgIds = session.pgId === 'all' ? assignment.pgIds : [session.pgId];
    const pgs = db.pgs.filter((p) => pgIds.includes(p.id));
    return {
      user,
      role: session.role,
      pgId: session.pgId,
      pgIds,
      pgs,
      /** Every PG this person works for, whichever one is selected. Empty in the tenant role. */
      staffPgIds: session.role === 'tenant' ? [] : user.assignments.flatMap((a) => (a.role === 'tenant' ? [] : a.pgIds)),
      isOwner: session.role === 'owner',
      tenantId: user.tenantId,
      contexts: user.assignments.flatMap((a) => [
        ...(a.role === 'owner' && a.pgIds.length > 1 ? [{ role: a.role, pgId: 'all' as const }] : []),
        ...a.pgIds.map((pgId) => ({ role: a.role, pgId })),
      ]),
    };
  }, [db, session]);
}

/* ---------- Actions ---------- */

function pushNotification(db: DB, userIds: ID[], n: Omit<AppNotification, 'id' | 'userId' | 'read' | 'at'>) {
  for (const userId of userIds) {
    db.notifications.unshift({ id: newId('ntf'), userId, read: false, at: today(), ...n });
  }
}

const staffFor = (db: DB, pgId: ID) =>
  db.users.filter((u) => u.assignments.some((a) => a.role !== 'tenant' && a.pgIds.includes(pgId))).map((u) => u.id);
const userForTenant = (db: DB, tenantId: ID) => db.users.filter((u) => u.tenantId === tenantId).map((u) => u.id);

function confirmInto(db: DB, payment: Payment, byUserId: ID, preferDueId?: ID) {
  const pg = db.pgs.find((p) => p.id === payment.pgId)!;
  const stayDues = db.dues.filter((d) => d.stayId === payment.stayId);
  const { allocations } = allocate(stayDues, payment.amount, preferDueId);
  for (const a of allocations) {
    const due = db.dues.find((d) => d.id === a.dueId)!;
    due.paid += a.amount;
  }
  const r = nextReceiptNo(db, pg);
  db.receiptCounters[pg.id] = r.counter;
  payment.status = 'confirmed';
  payment.allocations = allocations;
  payment.receiptNo = r.receiptNo;
  payment.by = byUserId;
}

function makeActions(update: (fn: Mutator) => void, getSession: () => Session | null, getDb: () => DB) {
  const me = () => getSession()?.userId ?? 'system';
  const myName = (db: DB) => db.users.find((u) => u.id === me())?.name ?? 'Staff';

  return {
    /** Staff record cash or UPI they have already checked. A receipt is created at once. */
    recordPayment(x: { stayId: ID; amount: Paise; mode: PaymentMode; reference?: string; date?: ISODate; note?: string; dueId?: ID }) {
      let receiptNo = '';
      update((db) => {
        const stay = db.stays.find((s) => s.id === x.stayId)!;
        const p: Payment = {
          id: newId('pay'),
          tenantId: stay.tenantId,
          stayId: stay.id,
          pgId: stay.pgId,
          amount: x.amount,
          mode: x.mode,
          status: 'submitted',
          date: x.date ?? today(),
          reference: x.reference,
          note: x.note,
          allocations: [],
        };
        confirmInto(db, p, me(), x.dueId);
        receiptNo = p.receiptNo!;
        db.payments.unshift(p);
        pushNotification(db, userForTenant(db, stay.tenantId), {
          title: 'Payment received',
          body: `Receipt ${p.receiptNo} for your ${x.mode === 'cash' ? 'cash' : 'UPI'} payment.`,
          icon: 'payment',
          href: `/receipt/${p.id}`,
        });
      });
      return receiptNo;
    },

    /** A tenant reports a UPI payment. It counts only after staff confirm it (section 9.3). */
    submitUpi(x: { stayId: ID; amount: Paise; reference: string }) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === x.stayId)!;
        db.payments.unshift({
          id: newId('pay'),
          tenantId: stay.tenantId,
          stayId: stay.id,
          pgId: stay.pgId,
          amount: x.amount,
          mode: 'upi',
          status: 'submitted',
          date: today(),
          reference: x.reference,
          allocations: [],
        });
        const name = db.tenants.find((t) => t.id === stay.tenantId)?.name ?? 'A tenant';
        pushNotification(db, staffFor(db, stay.pgId), {
          title: 'UPI payment to confirm',
          body: `${name} paid by UPI. Check your bank and confirm.`,
          icon: 'payment',
          href: '/money?tab=confirm',
        });
      });
    },

    isReferenceUsed(reference: string) {
      return getDb().payments.some((p) => p.reference === reference && p.status !== 'rejected');
    },

    confirmPayment(paymentId: ID) {
      update((db) => {
        const p = db.payments.find((x) => x.id === paymentId);
        if (!p || p.status !== 'submitted') return;
        confirmInto(db, p, me());
        pushNotification(db, userForTenant(db, p.tenantId), {
          title: 'Payment confirmed',
          body: `Your UPI payment is confirmed. Receipt ${p.receiptNo}.`,
          icon: 'payment',
          href: `/receipt/${p.id}`,
        });
      });
    },

    rejectPayment(paymentId: ID, reason: string) {
      update((db) => {
        const p = db.payments.find((x) => x.id === paymentId);
        if (!p || p.status !== 'submitted') return;
        p.status = 'rejected';
        p.rejectReason = reason;
        p.by = me();
        pushNotification(db, userForTenant(db, p.tenantId), {
          title: 'Payment not found',
          body: `We could not find your UPI payment. Reason: ${reason}`,
          icon: 'payment',
          href: '/payments',
        });
      });
    },

    waiveDue(dueId: ID, reason: string) {
      update((db) => {
        const d = db.dues.find((x) => x.id === dueId);
        if (d) d.waived = { reason, by: me() };
      });
    },

    /** Adds a tenant to a bed. A future start date reserves the bed; today or earlier makes it occupied. */
    moveIn(x: {
      name: string;
      phone: string;
      email: string;
      occupation: string;
      emergencyName: string;
      emergencyPhone: string;
      bedId: ID;
      rent: Paise;
      deposit: Paise;
      from: ISODate;
    }) {
      // The database will enforce this with a constraint; the app checks first for a clear message.
      if (getDb().stays.some((s) => s.bedId === x.bedId && s.status !== 'closed')) {
        throw new Error('This bed already has a tenant. Choose another bed.');
      }
      const tenantId = newId('t');
      update((db) => {
        const bed = db.beds.find((b) => b.id === x.bedId)!;
        db.tenants.push({
          id: tenantId,
          name: x.name,
          phone: x.phone,
          email: x.email,
          occupation: x.occupation,
          emergencyName: x.emergencyName,
          emergencyPhone: x.emergencyPhone,
        });
        const stay: Stay = {
          id: `stay_${tenantId}`,
          tenantId,
          pgId: bed.pgId,
          bedId: bed.id,
          status: x.from > today() ? 'reserved' : 'active',
          rent: x.rent,
          deposit: x.deposit,
          from: x.from,
          documents: { id: 'missing', photo: 'missing', agreement: 'missing', police: 'missing' },
        };
        db.stays.push(stay);
        bed.vacantSince = undefined;
        bed.blocked = undefined;
        if (x.deposit > 0) {
          db.dues.push({
            id: newId('due'),
            stayId: stay.id,
            tenantId,
            pgId: bed.pgId,
            kind: 'deposit',
            month: monthKey(x.from),
            label: 'Security deposit',
            amount: x.deposit,
            paid: 0,
            dueDate: x.from,
          });
        }
        if (stay.status === 'active') db.dues.push(...generateRentDues(db));
        db.invites.unshift({
          id: newId('inv'),
          name: x.name,
          contact: x.phone,
          role: 'tenant',
          pgIds: [bed.pgId],
          sentOn: today(),
          expiresOn: addDays(today(), 7),
          status: 'pending',
        });
      });
      return tenantId;
    },

    /** Marks a reserved tenant as arrived: the stay becomes active and rent starts. */
    checkIn(stayId: ID) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === stayId);
        if (!stay || stay.status !== 'reserved') return;
        stay.status = 'active';
        if (stay.from > today()) stay.from = today();
        db.dues.push(...generateRentDues(db));
        applyCredit(db);
      });
    },

    giveNotice(stayId: ID, leaving: ISODate) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === stayId);
        if (!stay || stay.status !== 'active') return;
        stay.status = 'notice';
        stay.noticeGivenOn = today();
        stay.to = leaving;
        const name = db.tenants.find((t) => t.id === stay.tenantId)?.name ?? 'A tenant';
        pushNotification(db, staffFor(db, stay.pgId), {
          title: 'Tenant gave notice',
          body: `${name} will move out on ${leaving}.`,
          icon: 'tenant',
          href: `/tenants/${stay.tenantId}`,
        });
      });
    },

    withdrawNotice(stayId: ID) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === stayId);
        if (!stay || stay.status !== 'notice') return;
        stay.status = 'active';
        stay.to = undefined;
        stay.noticeGivenOn = undefined;
      });
    },

    /** Closes a stay with its settlement. The bed becomes vacant. */
    checkOut(stayId: ID, deductions: SettlementLine[], on: ISODate = today()) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === stayId);
        if (!stay || stay.status === 'closed') return;
        const credit = creditForStay(db, stay);
        const result = settle(stay.deposit + credit, deductions);
        stay.status = 'closed';
        stay.to = on;
        stay.settlement = { deductions, ...result, credit: credit || undefined, settledOn: on };
        // Unpaid rent is settled from the deposit, so those dues are cleared.
        for (const d of db.dues.filter((x) => x.stayId === stayId && x.paid < x.amount && !x.waived)) {
          d.waived = { reason: 'Settled from deposit at move-out', by: me() };
        }
        // Whatever the deposit could not cover stays as a due.
        if (result.stillDue > 0) {
          db.dues.push({
            id: newId('due'),
            stayId,
            tenantId: stay.tenantId,
            pgId: stay.pgId,
            kind: 'settlement',
            month: monthKey(on),
            label: 'Move-out balance',
            amount: result.stillDue,
            paid: 0,
            dueDate: on,
          });
        }
        const bed = db.beds.find((b) => b.id === stay.bedId);
        if (bed) bed.vacantSince = on;
      });
    },

    toggleBlock(bedId: ID, reason?: string) {
      update((db) => {
        const bed = db.beds.find((b) => b.id === bedId);
        if (!bed) return;
        if (bed.blocked) {
          bed.blocked = undefined;
          bed.vacantSince = today();
        } else {
          bed.blocked = { reason: reason || 'Not for rent', since: today() };
        }
      });
    },

    setDocument(stayId: ID, kind: DocKind, status: Stay['documents'][DocKind]) {
      update((db) => {
        const stay = db.stays.find((s) => s.id === stayId);
        if (stay) stay.documents[kind] = status;
      });
    },

    /** Returns false when the amount is more than the cash this person still has to hand over. */
    recordHandover(pgId: ID, amount: Paise, note?: string): boolean {
      const position = cashPositions(getDb(), [pgId]).find((p) => p.managerId === me());
      if (amount <= 0 || !position || amount > position.holding - position.pendingHandover) return false;
      update((db) => {
        db.handovers.unshift({ id: newId('ho'), pgId, managerId: me(), amount, date: today(), status: 'recorded', note });
        const owners = db.users.filter((u) => u.assignments.some((a) => a.role === 'owner' && a.pgIds.includes(pgId))).map((u) => u.id);
        pushNotification(db, owners, {
          title: 'Cash handover recorded',
          body: `${myName(db)} recorded a cash handover. Confirm it when you receive the money.`,
          icon: 'handover',
          href: '/money?tab=cash',
        });
      });
      return true;
    },

    confirmHandover(id: ID) {
      update((db) => {
        const h = db.handovers.find((x) => x.id === id);
        if (h) h.status = 'confirmed';
      });
    },

    disputeHandover(id: ID, note: string) {
      update((db) => {
        const h = db.handovers.find((x) => x.id === id);
        if (h) {
          h.status = 'disputed';
          h.note = note;
        }
      });
    },

    addComplaint(x: { stayId: ID; category: ComplaintCategory; title: string; description: string }) {
      const id = newId('cmp');
      update((db) => {
        const stay = db.stays.find((s) => s.id === x.stayId)!;
        const name = db.tenants.find((t) => t.id === stay.tenantId)?.name ?? 'Tenant';
        const c: Complaint = {
          id,
          pgId: stay.pgId,
          tenantId: stay.tenantId,
          bedId: stay.bedId,
          category: x.category,
          title: x.title,
          description: x.description,
          status: 'open',
          createdAt: today(),
          updates: [{ at: today(), by: name, text: 'Complaint raised' }],
        };
        db.complaints.unshift(c);
        pushNotification(db, staffFor(db, stay.pgId), { title: 'New complaint', body: x.title, icon: 'complaint', href: `/complaints/${id}` });
      });
      return id;
    },

    updateComplaint(id: ID, status: ComplaintStatus, text: string) {
      update((db) => {
        const c = db.complaints.find((x) => x.id === id);
        if (!c) return;
        c.status = status;
        c.updates.push({ at: today(), by: myName(db), text });
        pushNotification(db, userForTenant(db, c.tenantId), { title: 'Complaint update', body: text, icon: 'complaint', href: `/complaints/${id}` });
      });
    },

    postNotice(x: { pgIds: ID[]; title: string; body: string; pinned: boolean }) {
      update((db) => {
        for (const pgId of x.pgIds) {
          db.notices.unshift({ id: newId('ntc'), pgId, title: x.title, body: x.body, pinned: x.pinned, postedBy: myName(db), at: today() });
          const tenantUsers = db.stays
            .filter((s) => s.pgId === pgId && s.status !== 'closed')
            .flatMap((s) => userForTenant(db, s.tenantId));
          pushNotification(db, tenantUsers, { title: 'New notice', body: x.title, icon: 'notice', href: '/notices' });
        }
      });
    },

    deleteNotice(id: ID) {
      update((db) => {
        db.notices = db.notices.filter((n) => n.id !== id);
      });
    },

    /** Creates a PG with rooms in bulk: "Floor 1, rooms 101 to 110, 2 beds each" (section 8.1). */
    addPG(x: {
      name: string;
      area: string;
      city: string;
      address: string;
      phone: string;
      upiId: string;
      dueDay: number;
      noticeDays: number;
      gender: PG['gender'];
      floors: { floor: number; from: number; to: number; type: RoomType; ac: boolean; rent: Paise; deposit: Paise }[];
    }) {
      const id = newId('pg');
      update((db) => {
        const code = x.name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || 'PG';
        db.pgs.push({
          id,
          code,
          name: x.name,
          area: x.area,
          city: x.city,
          address: x.address,
          phone: x.phone,
          upiId: x.upiId,
          dueDay: x.dueDay,
          noticeDays: x.noticeDays,
          gender: x.gender,
          lateFee: { kind: 'none', amount: 0, max: 0 },
          rules: [`Rent is due by the ${x.dueDay}th of every month.`, `${x.noticeDays} days’ notice is needed before moving out.`],
        });
        const bedsPer: Record<RoomType, number> = { single: 1, double: 2, triple: 3 };
        for (const f of x.floors) {
          for (let n = f.from; n <= f.to; n++) {
            const roomId = newId('room');
            db.rooms.push({ id: roomId, pgId: id, floor: f.floor, number: String(n), type: f.type, ac: f.ac, rent: f.rent, deposit: f.deposit });
            for (let b = 0; b < bedsPer[f.type]; b++) {
              db.beds.push({ id: newId('bed'), pgId: id, roomId, label: 'ABC'[b], vacantSince: today() });
            }
          }
        }
        db.receiptCounters[id] = 0;
        const user = db.users.find((u) => u.id === me());
        const owner = user?.assignments.find((a) => a.role === 'owner');
        if (owner) owner.pgIds.push(id);
      });
      return id;
    },

    inviteManager(x: { name: string; contact: string; pgIds: ID[] }) {
      update((db) => {
        db.invites.unshift({
          id: newId('inv'),
          name: x.name,
          contact: x.contact,
          role: 'manager',
          pgIds: x.pgIds,
          sentOn: today(),
          expiresOn: addDays(today(), 3),
          status: 'pending',
        });
      });
    },

    cancelInvite(id: ID) {
      update((db) => {
        const inv = db.invites.find((i) => i.id === id);
        if (inv) inv.status = 'cancelled';
      });
    },

    markAllRead(userId: ID) {
      update((db) => {
        for (const n of db.notifications) if (n.userId === userId) n.read = true;
      });
    },

    markRead(id: ID) {
      update((db) => {
        const n = db.notifications.find((x) => x.id === id);
        if (n) n.read = true;
      });
    },
  };
}

/** Rent preview for the move-in form: the first month's charge for a given start date. */
export function firstMonthPreview(rent: Paise, from: ISODate, pg: PG) {
  const fake: Stay = {
    id: 'preview',
    tenantId: '',
    pgId: pg.id,
    bedId: '',
    status: 'active',
    rent,
    deposit: 0,
    from,
    documents: { id: 'missing', photo: 'missing', agreement: 'missing', police: 'missing' },
  };
  return rentDueFor(fake, pg, monthKey(from));
}

export { rupees };
export type { User };
