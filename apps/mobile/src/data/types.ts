import type { ISODate, Paise } from '@staywise/shared';

export type ID = string;

export type StaffRole = 'owner' | 'manager';
export type SessionRole = StaffRole | 'tenant';

export interface Assignment {
  role: SessionRole;
  pgIds: ID[];
}

export interface User {
  id: ID;
  name: string;
  phone: string;
  email: string;
  assignments: Assignment[];
  /** Set when the user is also a tenant. */
  tenantId?: ID;
}

export interface LateFeeRule {
  kind: 'none' | 'fixed' | 'perDay';
  amount: Paise;
  max: Paise;
}

export interface PG {
  id: ID;
  code: string;
  name: string;
  area: string;
  city: string;
  address: string;
  phone: string;
  upiId: string;
  /** Day of the month rent is due. */
  dueDay: number;
  noticeDays: number;
  lateFee: LateFeeRule;
  rules: string[];
  gender: 'men' | 'women' | 'any';
}

export type RoomType = 'single' | 'double' | 'triple';

export interface Room {
  id: ID;
  pgId: ID;
  floor: number;
  number: string;
  type: RoomType;
  ac: boolean;
  rent: Paise;
  deposit: Paise;
}

export interface Bed {
  id: ID;
  pgId: ID;
  roomId: ID;
  label: string;
  blocked?: { reason: string; since: ISODate };
  /** Date the bed last became free, for "vacant for N days". */
  vacantSince?: ISODate;
}

export type BedStatus = 'vacant' | 'reserved' | 'occupied' | 'notice' | 'blocked';

export interface Tenant {
  id: ID;
  name: string;
  phone: string;
  email: string;
  occupation: string;
  emergencyName: string;
  emergencyPhone: string;
}

export type DocKind = 'id' | 'photo' | 'agreement' | 'police';
export type DocStatus = 'missing' | 'uploaded' | 'verified' | 'rejected';

export type StayStatus = 'reserved' | 'active' | 'notice' | 'closed';

export interface SettlementLine {
  label: string;
  amount: Paise;
}

export interface Settlement {
  deductions: SettlementLine[];
  refund: Paise;
  stillDue: Paise;
  /** Advance credit returned together with the deposit. */
  credit?: Paise;
  settledOn: ISODate;
}

export interface Stay {
  id: ID;
  tenantId: ID;
  pgId: ID;
  bedId: ID;
  status: StayStatus;
  rent: Paise;
  deposit: Paise;
  from: ISODate;
  /** Leaving date once notice is given, or the checkout date. */
  to?: ISODate;
  noticeGivenOn?: ISODate;
  documents: Record<DocKind, DocStatus>;
  settlement?: Settlement;
}

export type DueKind = 'rent' | 'deposit' | 'late_fee' | 'settlement';

export interface Due {
  id: ID;
  stayId: ID;
  tenantId: ID;
  pgId: ID;
  kind: DueKind;
  /** YYYY-MM for rent dues. */
  month: string;
  label: string;
  amount: Paise;
  paid: Paise;
  dueDate: ISODate;
  waived?: { reason: string; by: ID };
}

export type DueStatus = 'pending' | 'part' | 'paid' | 'late' | 'waived';

export type PaymentMode = 'cash' | 'upi';
export type PaymentStatus = 'submitted' | 'confirmed' | 'rejected';

export interface Payment {
  id: ID;
  tenantId: ID;
  stayId: ID;
  pgId: ID;
  amount: Paise;
  mode: PaymentMode;
  status: PaymentStatus;
  date: ISODate;
  reference?: string;
  /** Person who recorded cash or confirmed UPI. */
  by?: ID;
  receiptNo?: string;
  allocations: { dueId: ID; amount: Paise }[];
  rejectReason?: string;
  note?: string;
}

export type HandoverStatus = 'recorded' | 'confirmed' | 'disputed';

export interface Handover {
  id: ID;
  pgId: ID;
  managerId: ID;
  amount: Paise;
  date: ISODate;
  status: HandoverStatus;
  note?: string;
}

export type ComplaintCategory = 'electrical' | 'plumbing' | 'cleaning' | 'wifi' | 'furniture' | 'food' | 'other';
export type ComplaintStatus = 'open' | 'in_progress' | 'resolved';

export interface Complaint {
  id: ID;
  pgId: ID;
  tenantId: ID;
  bedId: ID;
  category: ComplaintCategory;
  title: string;
  description: string;
  status: ComplaintStatus;
  createdAt: ISODate;
  updates: { at: ISODate; by: string; text: string }[];
}

export interface Notice {
  id: ID;
  pgId: ID;
  title: string;
  body: string;
  postedBy: string;
  at: ISODate;
  pinned?: boolean;
}

export interface AppNotification {
  id: ID;
  userId: ID;
  title: string;
  body: string;
  at: ISODate;
  read: boolean;
  href?: string;
  icon: 'payment' | 'complaint' | 'notice' | 'tenant' | 'handover';
}

export interface Invite {
  id: ID;
  name: string;
  contact: string;
  role: 'manager' | 'tenant';
  pgIds: ID[];
  sentOn: ISODate;
  expiresOn: ISODate;
  status: 'pending' | 'accepted' | 'cancelled';
}

export interface DB {
  users: User[];
  pgs: PG[];
  rooms: Room[];
  beds: Bed[];
  tenants: Tenant[];
  stays: Stay[];
  dues: Due[];
  payments: Payment[];
  handovers: Handover[];
  complaints: Complaint[];
  notices: Notice[];
  notifications: AppNotification[];
  invites: Invite[];
  /** Last receipt number used, per PG. */
  receiptCounters: Record<ID, number>;
}

export interface Session {
  userId: ID;
  role: SessionRole;
  /** 'all' lets an owner see every PG together. */
  pgId: ID | 'all';
}
