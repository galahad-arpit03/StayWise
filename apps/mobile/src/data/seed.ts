/**
 * Sample data for the frontend while there is no backend: two PGs in Bengaluru, an owner, a manager
 * and a tenant. Dates are relative to today, so the data always looks current.
 */
import { addDays, addMonths, monthKey, rupees, type ISODate } from '@staywise/shared';

import { allocate, nextReceiptNo, rentDueFor, today } from './logic';
import type {
  AppNotification,
  Bed,
  Complaint,
  DB,
  DocKind,
  DocStatus,
  Due,
  Handover,
  Notice,
  PG,
  Payment,
  Room,
  RoomType,
  Stay,
  Tenant,
  User,
} from './types';

/* Deterministic random numbers, so the sample data is the same on every load. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const DEMO = {
  owner: 'u_ravi',
  manager: 'u_neha',
  tenant: 'u_priya',
} as const;

const NAMES_ANY = [
  'Ananya Singh', 'Rohan Gupta', 'Ishita Kapoor', 'Karthik Iyer', 'Meera Pillai', 'Siddharth Rao',
  'Sneha Kulkarni', 'Aditya Joshi', 'Pooja Shetty', 'Nikhil Menon', 'Kavya Hegde', 'Harsh Agarwal',
  'Divya Krishnan', 'Tanvi Desai', 'Varun Malhotra', 'Shreya Banerjee', 'Ritika Saxena', 'Ayesha Siddiqui',
  'Lakshmi Narayanan', 'Rajat Arora',
];
const NAMES_MEN = [
  'Aarav Mehta', 'Vikram Reddy', 'Arjun Nair', 'Rahul Bansal', 'Manish Yadav', 'Abhishek Tiwari',
  'Neeraj Chauhan', 'Yash Patil', 'Aman Khan', 'Deepak Kumar', 'Sameer Sheikh', 'Gaurav Mishra',
  'Kunal Jain', 'Prateek Sinha', 'Farhan Ali', 'Akash Dubey', 'Sanjay Bhat', 'Mohit Choudhary',
];
const OCCUPATIONS = [
  'Software engineer, Infosys', 'Product designer, Swiggy', 'Data analyst, Flipkart', 'MBA student, Christ University',
  'QA engineer, Wipro', 'Account manager, Razorpay', 'Developer, Zerodha', 'Student, PES University',
  'Consultant, Deloitte', 'Support lead, Freshworks',
];

const ROOM_TYPES: Record<RoomType, number> = { single: 1, double: 2, triple: 3 };

export function createSeed(): DB {
  const rand = rng(42);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const phone = () => `+91 9${Math.floor(rand() * 9 + 1)}${String(Math.floor(rand() * 1e8)).padStart(8, '0')}`;
  const now = today();
  const thisMonth = monthKey(now);

  const pgs: PG[] = [
    {
      id: 'pg_sun',
      code: 'SR',
      name: 'Sunrise Residency',
      area: 'Koramangala 5th Block',
      city: 'Bengaluru',
      address: '42, 17th Main, Koramangala 5th Block, Bengaluru 560095',
      phone: '+91 98450 12345',
      upiId: 'sunriseresidency@okhdfcbank',
      dueDay: 5,
      noticeDays: 30,
      lateFee: { kind: 'perDay', amount: rupees(50), max: rupees(500) },
      gender: 'any',
      rules: [
        'Main gate closes at 11:30 pm. Inform the manager if you will be late.',
        'Guests may visit the common area between 9 am and 9 pm.',
        'Rent is due by the 5th of every month.',
        'Thirty days’ notice is needed before moving out.',
        'No smoking or alcohol inside the building.',
      ],
    },
    {
      id: 'pg_gv',
      code: 'GV',
      name: 'Green Valley PG for Men',
      area: 'HSR Layout Sector 2',
      city: 'Bengaluru',
      address: '118, 27th Cross, HSR Layout Sector 2, Bengaluru 560102',
      phone: '+91 99001 54321',
      upiId: 'greenvalleypg@okicici',
      dueDay: 10,
      noticeDays: 15,
      lateFee: { kind: 'none', amount: 0, max: 0 },
      gender: 'men',
      rules: [
        'Main gate closes at 11 pm.',
        'Rent is due by the 10th of every month.',
        'Fifteen days’ notice is needed before moving out.',
        'Keep common areas clean; cleaning is done daily at 10 am.',
      ],
    },
  ];

  /* Rooms and beds */
  const rooms: Room[] = [];
  const beds: Bed[] = [];
  const layout: Record<string, { floors: number; plan: { type: RoomType; ac: boolean; rent: number }[] }> = {
    pg_sun: {
      floors: 3,
      plan: [
        { type: 'single', ac: true, rent: 14000 },
        { type: 'double', ac: true, rent: 9500 },
        { type: 'double', ac: false, rent: 8000 },
        { type: 'triple', ac: false, rent: 6500 },
      ],
    },
    pg_gv: {
      floors: 2,
      plan: [
        { type: 'double', ac: false, rent: 8500 },
        { type: 'double', ac: false, rent: 8500 },
        { type: 'triple', ac: false, rent: 6000 },
        { type: 'triple', ac: false, rent: 6000 },
        { type: 'single', ac: true, rent: 12000 },
      ],
    },
  };
  for (const pg of pgs) {
    const { floors, plan } = layout[pg.id];
    for (let f = 1; f <= floors; f++) {
      plan.forEach((p, i) => {
        const number = `${f}0${i + 1}`;
        const room: Room = {
          id: `room_${pg.code}${number}`,
          pgId: pg.id,
          floor: f,
          number,
          type: p.type,
          ac: p.ac,
          rent: rupees(p.rent),
          deposit: rupees(p.rent * 2),
        };
        rooms.push(room);
        for (let b = 0; b < ROOM_TYPES[p.type]; b++) {
          beds.push({ id: `bed_${pg.code}${number}${'ABC'[b]}`, pgId: pg.id, roomId: room.id, label: 'ABC'[b] });
        }
      });
    }
  }

  /* Tenants and stays */
  const tenants: Tenant[] = [];
  const stays: Stay[] = [];
  const namePools: Record<string, string[]> = { pg_sun: [...NAMES_ANY], pg_gv: [...NAMES_MEN] };
  const allDocs = (s: DocStatus): Record<DocKind, DocStatus> => ({ id: s, photo: s, agreement: s, police: s });

  const vacantPlan: Record<string, { vacant: number; blocked: number; reserved: number; notice: number }> = {
    pg_sun: { vacant: 2, blocked: 1, reserved: 1, notice: 1 },
    pg_gv: { vacant: 3, blocked: 0, reserved: 0, notice: 1 },
  };

  const PRIYA_BED = 'bed_SR202A';

  for (const pg of pgs) {
    const pgBeds = beds.filter((b) => b.pgId === pg.id);
    const plan = vacantPlan[pg.id];
    // Choose which beds are vacant, blocked, reserved or on notice, spread across floors.
    const order = pgBeds.map((b, i) => ({ b, k: (i * 7) % pgBeds.length })).sort((a, b) => a.k - b.k).map((x) => x.b);
    const special = order.filter((b) => b.id !== PRIYA_BED);
    const vacant = new Set(special.slice(0, plan.vacant).map((b) => b.id));
    const blocked = new Set(special.slice(plan.vacant, plan.vacant + plan.blocked).map((b) => b.id));
    const reserved = new Set(special.slice(plan.vacant + plan.blocked, plan.vacant + plan.blocked + plan.reserved).map((b) => b.id));
    const notice = new Set(
      special.slice(plan.vacant + plan.blocked + plan.reserved, plan.vacant + plan.blocked + plan.reserved + plan.notice).map((b) => b.id),
    );

    pgBeds.forEach((bed, i) => {
      if (vacant.has(bed.id)) {
        bed.vacantSince = addDays(now, -Math.floor(rand() * 20 + 3));
        return;
      }
      if (blocked.has(bed.id)) {
        bed.blocked = { reason: 'Ceiling leak being repaired', since: addDays(now, -6) };
        return;
      }
      const room = rooms.find((r) => r.id === bed.roomId)!;
      const isPriya = bed.id === PRIYA_BED;
      const name = isPriya ? 'Priya Nair' : namePools[pg.id].shift() ?? pick(NAMES_ANY);
      const tenantId = isPriya ? 't_priya' : `t_${pg.code}${i}`;
      tenants.push({
        id: tenantId,
        name,
        phone: isPriya ? '+91 98860 22771' : phone(),
        email: `${name.split(' ')[0].toLowerCase()}.${name.split(' ')[1].toLowerCase()}@gmail.com`,
        occupation: isPriya ? 'UX designer, Razorpay' : pick(OCCUPATIONS),
        emergencyName: isPriya ? 'Suma Nair (mother)' : `${pick(['Ramesh', 'Sunita', 'Anil', 'Geeta', 'Vijay'])} ${name.split(' ')[1]}`,
        emergencyPhone: phone(),
      });

      const monthsAgo = isPriya ? 7 : Math.floor(rand() * 13) + 1;
      // One tenant in each PG joined this month, so a part-month due appears.
      const joinedThisMonth = !isPriya && i === 3;
      let from = joinedThisMonth ? `${thisMonth}-${String(Math.min(Number(now.slice(8)), 3)).padStart(2, '0')}` : addMonths(now, -monthsAgo);
      from = `${from.slice(0, 8)}${String(Math.min(Number(from.slice(8)), 28)).padStart(2, '0')}`;

      const isReserved = reserved.has(bed.id);
      const isNotice = notice.has(bed.id);
      const stay: Stay = {
        id: `stay_${tenantId}`,
        tenantId,
        pgId: pg.id,
        bedId: bed.id,
        status: isReserved ? 'reserved' : isNotice ? 'notice' : 'active',
        rent: room.rent,
        deposit: room.deposit,
        from: isReserved ? addDays(now, 4) : from,
        documents: isReserved
          ? { id: 'uploaded', photo: 'uploaded', agreement: 'missing', police: 'missing' }
          : rand() < 0.75
            ? allDocs('verified')
            : { id: 'verified', photo: 'verified', agreement: 'uploaded', police: 'missing' },
      };
      if (isPriya) stay.documents = { id: 'verified', photo: 'verified', agreement: 'verified', police: 'uploaded' };
      if (isNotice) {
        stay.noticeGivenOn = addDays(now, -12);
        stay.to = addDays(now, pg.noticeDays - 12);
      }
      stays.push(stay);
    });
  }

  /* Two past tenants, so the "Past" filter has something in it */
  const past: { name: string; pgId: string; bedId: string }[] = [
    { name: 'Rakesh Pandey', pgId: 'pg_gv', bedId: beds.find((b) => b.pgId === 'pg_gv' && b.vacantSince)!.id },
    { name: 'Nandini Rao', pgId: 'pg_sun', bedId: beds.find((b) => b.pgId === 'pg_sun' && b.vacantSince)!.id },
  ];
  past.forEach((p, i) => {
    const tenantId = `t_past${i}`;
    tenants.push({
      id: tenantId,
      name: p.name,
      phone: phone(),
      email: `${p.name.split(' ')[0].toLowerCase()}@gmail.com`,
      occupation: pick(OCCUPATIONS),
      emergencyName: 'Family',
      emergencyPhone: phone(),
    });
    const bed = beds.find((b) => b.id === p.bedId)!;
    const room = rooms.find((r) => r.id === bed.roomId)!;
    stays.push({
      id: `stay_${tenantId}`,
      tenantId,
      pgId: p.pgId,
      bedId: p.bedId,
      status: 'closed',
      rent: room.rent,
      deposit: room.deposit,
      from: addMonths(now, -10),
      to: bed.vacantSince!,
      noticeGivenOn: addDays(bed.vacantSince!, -30),
      documents: allDocs('verified'),
      settlement: {
        deductions: [{ label: 'Deep cleaning', amount: rupees(800) }],
        refund: room.deposit - rupees(800),
        stillDue: 0,
        settledOn: bed.vacantSince!,
      },
    });
  });

  /* Rent dues for the last four months */
  const dues: Due[] = [];
  const months = [3, 2, 1, 0].map((n) => monthKey(addMonths(`${thisMonth}-01`, -n)));
  for (const stay of stays) {
    if (stay.status === 'reserved' || stay.status === 'closed') continue;
    const pg = pgs.find((p) => p.id === stay.pgId)!;
    for (const m of months) {
      const d = rentDueFor(stay, pg, m);
      if (d) dues.push(d);
    }
  }

  /* Payments */
  const db: DB = {
    users: [],
    pgs,
    rooms,
    beds,
    tenants,
    stays,
    dues,
    payments: [],
    handovers: [],
    complaints: [],
    notices: [],
    notifications: [],
    invites: [],
    receiptCounters: { pg_sun: 312, pg_gv: 187 },
  };

  const pay = (due: Due, amount: number, mode: 'cash' | 'upi', date: ISODate, status: Payment['status'] = 'confirmed') => {
    const pg = pgs.find((p) => p.id === due.pgId)!;
    const p: Payment = {
      id: `pay_${db.payments.length + 1}`,
      tenantId: due.tenantId,
      stayId: due.stayId,
      pgId: due.pgId,
      amount,
      mode,
      status,
      date,
      reference: mode === 'upi' ? String(Math.floor(rand() * 9e11 + 1e11)) : undefined,
      by: status === 'confirmed' ? (mode === 'cash' ? DEMO.manager : pg.id === 'pg_sun' ? DEMO.owner : DEMO.manager) : undefined,
      allocations: [],
    };
    if (status === 'confirmed') {
      const { allocations } = allocate([due], amount);
      p.allocations = allocations;
      for (const a of allocations) due.paid += a.amount;
      const r = nextReceiptNo(db, pg);
      p.receiptNo = r.receiptNo;
      db.receiptCounters[pg.id] = r.counter;
    }
    db.payments.push(p);
  };

  const sortedDues = [...dues].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  for (const due of sortedDues) {
    const isCurrent = due.month === thisMonth;
    const isPrev = months.indexOf(due.month) === 2;
    const mode = rand() < 0.68 ? 'upi' : 'cash';
    const paidOn = (offset: number) => {
      const d = addDays(due.dueDate, offset);
      return d > now ? now : d;
    };
    if (due.tenantId === 't_priya') {
      if (!isCurrent) pay(due, due.amount, 'upi', paidOn(-1));
      continue;
    }
    if (!isCurrent) {
      // One tenant still owes part of last month.
      if (isPrev && due.tenantId === tenants[5]?.id) pay(due, Math.round(due.amount / 2 / 100) * 100, 'cash', paidOn(3));
      else pay(due, due.amount, mode, paidOn(Math.floor(rand() * 6) - 2));
      continue;
    }
    const r = rand();
    if (now < due.dueDate) {
      if (r < 0.35) pay(due, due.amount, mode, now);
    } else if (r < 0.62) pay(due, due.amount, mode, paidOn(Math.floor(rand() * 4) - 2));
    else if (r < 0.72) pay(due, Math.round((due.amount * 0.5) / 100) * 100, 'cash', paidOn(1));
    else if (r < 0.8) pay(due, due.amount, 'upi', addDays(now, -1), 'submitted');
  }

  /* Cash handovers by the manager */
  const cashThrough = (pgId: string, before: ISODate) =>
    db.payments.filter((p) => p.pgId === pgId && p.mode === 'cash' && p.status === 'confirmed' && p.date < before).reduce((s, p) => s + p.amount, 0);
  const handovers: Handover[] = [];
  for (const pg of pgs) {
    // Everything collected before this month was handed over and confirmed.
    const before = cashThrough(pg.id, `${thisMonth}-01`);
    if (before > 0) {
      handovers.push({ id: `ho_${pg.code}1`, pgId: pg.id, managerId: DEMO.manager, amount: before, date: `${thisMonth}-02`, status: 'confirmed' });
    }
    // Part of this month's cash has been handed over and waits for the owner to confirm.
    const thisMonthCash = cashThrough(pg.id, addDays(now, 1)) - before;
    const recorded = Math.floor((thisMonthCash * 0.6) / 100000) * 100000;
    if (recorded > 0) {
      handovers.push({
        id: `ho_${pg.code}2`,
        pgId: pg.id,
        managerId: DEMO.manager,
        amount: recorded,
        date: addDays(now, -1),
        status: 'recorded',
        note: 'Handed over at the office',
      });
    }
  }
  db.handovers = handovers;

  /* Complaints */
  const someStays = stays.filter((s) => s.status === 'active');
  const complaint = (c: Omit<Complaint, 'id'>, i: number): Complaint => ({ id: `cmp_${i}`, ...c });
  db.complaints = [
    complaint(
      {
        pgId: 'pg_sun',
        tenantId: 't_priya',
        bedId: PRIYA_BED,
        category: 'wifi',
        title: 'Wi-Fi keeps disconnecting in room 202',
        description: 'The Wi-Fi drops every few minutes in the evening, which makes video calls impossible.',
        status: 'in_progress',
        createdAt: addDays(now, -3),
        updates: [
          { at: addDays(now, -3), by: 'Priya Nair', text: 'Complaint raised' },
          { at: addDays(now, -2), by: 'Neha Verma', text: 'Technician from the internet provider is booked for tomorrow.' },
        ],
      },
      1,
    ),
    ...someStays.slice(0, 6).map((s, i) =>
      complaint(
        {
          pgId: s.pgId,
          tenantId: s.tenantId,
          bedId: s.bedId,
          ...[
            { category: 'electrical' as const, title: 'Fan making a loud noise', description: 'The ceiling fan rattles at high speed.' },
            { category: 'plumbing' as const, title: 'Bathroom tap leaking', description: 'The tap in the attached bathroom drips all night.' },
            { category: 'cleaning' as const, title: 'Room not cleaned for two days', description: 'Housekeeping skipped our room on Monday and Tuesday.' },
            { category: 'furniture' as const, title: 'Cupboard door is broken', description: 'The left door hinge has come off.' },
            { category: 'food' as const, title: 'Dinner served cold', description: 'Dinner was cold three nights this week.' },
            { category: 'electrical' as const, title: 'Geyser not heating', description: 'No hot water since this morning.' },
          ][i],
          status: (['open', 'open', 'resolved', 'in_progress', 'resolved', 'open'] as const)[i],
          createdAt: addDays(now, -(i * 2 + 1)),
          updates: [{ at: addDays(now, -(i * 2 + 1)), by: 'Tenant', text: 'Complaint raised' }],
        },
        i + 2,
      ),
    ),
  ];

  /* Notices */
  const notices: Notice[] = [
    {
      id: 'ntc_1',
      pgId: 'pg_sun',
      title: 'Water supply off on Sunday morning',
      body: 'The overhead tank is being cleaned this Sunday. There will be no water from 10 am to 1 pm. Please store water the night before.',
      postedBy: 'Neha Verma',
      at: addDays(now, -1),
      pinned: true,
    },
    {
      id: 'ntc_2',
      pgId: 'pg_sun',
      title: 'New Year’s Eve gate timing',
      body: 'On 31 December the main gate will stay open until 1:30 am. Please carry your ID card.',
      postedBy: 'Ravi Sharma',
      at: addDays(now, -4),
    },
    {
      id: 'ntc_3',
      pgId: 'pg_gv',
      title: 'Pest control on Saturday',
      body: 'Pest control will be done on all floors on Saturday between 11 am and 2 pm. Please keep food items closed.',
      postedBy: 'Neha Verma',
      at: addDays(now, -2),
    },
    {
      id: 'ntc_4',
      pgId: 'pg_sun',
      title: 'Pay rent by UPI and add the reference number',
      body: 'When you pay by UPI, enter the 12-digit reference number in the app so we can confirm your payment quickly.',
      postedBy: 'Ravi Sharma',
      at: addDays(now, -15),
    },
  ];
  db.notices = notices;

  /* Users */
  const users: User[] = [
    {
      id: DEMO.owner,
      name: 'Ravi Sharma',
      phone: '+91 98450 12345',
      email: 'ravi.sharma@example.com',
      assignments: [
        { role: 'owner', pgIds: ['pg_sun', 'pg_gv'] },
        { role: 'manager', pgIds: ['pg_sun'] },
      ],
    },
    {
      id: DEMO.manager,
      name: 'Neha Verma',
      phone: '+91 99001 54321',
      email: 'neha.verma@example.com',
      assignments: [{ role: 'manager', pgIds: ['pg_sun', 'pg_gv'] }],
    },
    {
      id: DEMO.tenant,
      name: 'Priya Nair',
      phone: '+91 98860 22771',
      email: 'priya.nair@gmail.com',
      assignments: [{ role: 'tenant', pgIds: ['pg_sun'] }],
      tenantId: 't_priya',
    },
  ];
  db.users = users;

  /* Notifications */
  const submitted = db.payments.filter((p) => p.status === 'submitted');
  const n = (userId: string, i: number, x: Omit<AppNotification, 'id' | 'userId' | 'read'>, read = false): AppNotification => ({
    id: `ntf_${userId}_${i}`,
    userId,
    read,
    ...x,
  });
  const nameOf = (tid: string) => tenants.find((t) => t.id === tid)?.name ?? 'A tenant';
  db.notifications = [
    ...submitted.map((p, i) =>
      n(DEMO.owner, i, { title: 'UPI payment to confirm', body: `${nameOf(p.tenantId)} paid by UPI. Check your bank and confirm.`, at: p.date, icon: 'payment', href: '/money?tab=confirm' }),
    ),
    n(DEMO.owner, 10, { title: 'Cash handover recorded', body: 'Neha Verma recorded a cash handover. Confirm it when you receive the money.', at: addDays(now, -2), icon: 'handover', href: '/money?tab=cash' }),
    n(DEMO.owner, 11, { title: 'Tenant gave notice', body: 'A tenant at Green Valley gave notice to move out.', at: addDays(now, -12), icon: 'tenant', href: '/tenants?filter=notice' }, true),
    ...submitted.map((p, i) =>
      n(DEMO.manager, i, { title: 'UPI payment to confirm', body: `${nameOf(p.tenantId)} paid by UPI.`, at: p.date, icon: 'payment', href: '/money?tab=confirm' }),
    ),
    n(DEMO.manager, 10, { title: 'New complaint', body: 'Geyser not heating', at: addDays(now, -11), icon: 'complaint', href: '/complaints' }, true),
    n(DEMO.tenant, 1, { title: 'Rent due', body: `Your rent for this month is due.`, at: `${thisMonth}-01`, icon: 'payment', href: '/pay' }),
    n(DEMO.tenant, 2, { title: 'Complaint update', body: 'Technician from the internet provider is booked for tomorrow.', at: addDays(now, -2), icon: 'complaint', href: `/complaints/cmp_1` }),
    n(DEMO.tenant, 3, { title: 'New notice', body: 'Water supply off on Sunday morning', at: addDays(now, -1), icon: 'notice', href: '/notices' }),
  ];

  db.invites = [
    {
      id: 'inv_1',
      name: 'Tarun Bhatia',
      contact: '+91 97400 11223',
      role: 'tenant',
      pgIds: ['pg_gv'],
      sentOn: addDays(now, -1),
      expiresOn: addDays(now, 6),
      status: 'pending',
    },
  ];

  return db;
}
