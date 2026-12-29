// Database tables, written with Drizzle. See docs/PLAN.md section 21 for the full data model.
// After changing this file, run `npm run db:generate` and then `npm run db:migrate`.
//
// Conventions:
// - Money is a whole number of paise, never a decimal.
// - Every business record carries owner_account_id. Foreign keys that include it stop a record from
//   pointing at another owner's PG, room or bed.
// - Row-level security is on for every table and has no policies, so Supabase's public web API can read
//   nothing. The backend connects as the tables' owner and is not affected.
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });
const paise = (name: string) => bigint(name, { mode: 'number' });
const timestamps = {
  createdAt: at('created_at').notNull().defaultNow(),
  updatedAt: at('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const contactKind = pgEnum('contact_kind', ['email', 'phone']);
export const assignmentRole = pgEnum('assignment_role', ['owner', 'manager', 'warden', 'tenant']);
export const pgStatus = pgEnum('property_status', ['pending', 'active', 'rejected', 'suspended']);
export const pgGender = pgEnum('property_gender', ['men', 'women', 'any']);
export const lateFeeKind = pgEnum('late_fee_kind', ['none', 'fixed', 'per_day']);
export const roomType = pgEnum('room_type', ['single', 'double', 'triple']);

/* ---------- People ---------- */

/** One row per person. What they may do is stored in `assignments`, never here. */
export const users = pgTable('users', {
  id: id(),
  name: text('name').notNull(),
  /** Argon2id hash. Empty until the person sets a password. */
  passwordHash: text('password_hash'),
  locale: text('locale').notNull().default('en'),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  ...timestamps,
}).enableRLS();

/** Emails (lower case) and mobile numbers (+919876543210). Only verified ones can be used to log in. */
export const contacts = pgTable(
  'contacts',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: contactKind('kind').notNull(),
    value: text('value').notNull(),
    verifiedAt: at('verified_at'),
    ...timestamps,
  },
  (t) => [
    unique('contacts_user_kind_value_key').on(t.userId, t.kind, t.value),
    // Two people may type the same number, but only one can prove it is theirs.
    uniqueIndex('contacts_verified_value_key').on(t.kind, t.value).where(sql`${t.verifiedAt} is not null`),
    check(
      'contacts_value_format',
      sql`(${t.kind} = 'email' and ${t.value} = lower(${t.value}) and ${t.value} ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') or (${t.kind} = 'phone' and ${t.value} ~ '^[+][1-9][0-9]{7,14}$')`,
    ),
  ],
).enableRLS();

/* ---------- Property ---------- */

/** A PG business. One account can hold many PGs. */
export const ownerAccounts = pgTable('owner_accounts', {
  id: id(),
  name: text('name').notNull(),
  ...timestamps,
}).enableRLS();

export const pgs = pgTable(
  'pgs',
  {
    id: id(),
    ownerAccountId: uuid('owner_account_id')
      .notNull()
      .references(() => ownerAccounts.id),
    /** Short prefix for receipt numbers, such as SR in SR-0354. */
    code: text('code').notNull(),
    name: text('name').notNull(),
    area: text('area').notNull(),
    city: text('city').notNull(),
    address: text('address').notNull(),
    phone: text('phone'),
    gender: pgGender('gender').notNull().default('any'),
    status: pgStatus('status').notNull().default('pending'),
    /** Told to the owner when a registration is rejected or a PG is suspended. */
    statusReason: text('status_reason'),
    ...timestamps,
  },
  (t) => [
    unique('pgs_owner_code_key').on(t.ownerAccountId, t.code),
    unique('pgs_id_owner_key').on(t.id, t.ownerAccountId),
    check('pgs_code_format', sql`${t.code} ~ '^[A-Z0-9]{1,6}$'`),
  ],
).enableRLS();

/**
 * Rent and house rules, one row per PG. Kept apart because changing them needs its own permission.
 * Not called pg_settings: PostgreSQL has a built-in view with that name.
 */
export const propertySettings = pgTable(
  'property_settings',
  {
    pgId: uuid('pg_id').primaryKey(),
    ownerAccountId: uuid('owner_account_id').notNull(),
    upiId: text('upi_id'),
    /** Day of the month rent is due. Stops at 28 so that every month has the day. */
    dueDay: integer('due_day').notNull().default(5),
    noticeDays: integer('notice_days').notNull().default(30),
    lateFeeKind: lateFeeKind('late_fee_kind').notNull().default('none'),
    lateFeeAmount: paise('late_fee_amount').notNull().default(0),
    /** The most a per-day late fee can reach. */
    lateFeeMax: paise('late_fee_max').notNull().default(0),
    rules: text('rules')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ...timestamps,
  },
  (t) => [
    foreignKey({ name: 'property_settings_pg_fk', columns: [t.pgId, t.ownerAccountId], foreignColumns: [pgs.id, pgs.ownerAccountId] }).onDelete('cascade'),
    check('property_settings_due_day', sql`${t.dueDay} between 1 and 28`),
    check('property_settings_notice_days', sql`${t.noticeDays} between 0 and 365`),
    check(
      'property_settings_late_fee',
      sql`(${t.lateFeeKind} = 'none' and ${t.lateFeeAmount} = 0 and ${t.lateFeeMax} = 0) or (${t.lateFeeKind} = 'fixed' and ${t.lateFeeAmount} > 0 and ${t.lateFeeMax} = 0) or (${t.lateFeeKind} = 'per_day' and ${t.lateFeeAmount} > 0 and ${t.lateFeeMax} >= ${t.lateFeeAmount})`,
    ),
  ],
).enableRLS();

export const rooms = pgTable(
  'rooms',
  {
    id: id(),
    ownerAccountId: uuid('owner_account_id').notNull(),
    pgId: uuid('pg_id').notNull(),
    floor: integer('floor').notNull(),
    /** Text, because rooms can be called G1 or 101A. */
    number: text('number').notNull(),
    type: roomType('type').notNull(),
    ac: boolean('ac').notNull().default(false),
    /** Monthly rent for one bed. */
    rent: paise('rent').notNull(),
    deposit: paise('deposit').notNull(),
    ...timestamps,
  },
  (t) => [
    foreignKey({ name: 'rooms_pg_fk', columns: [t.pgId, t.ownerAccountId], foreignColumns: [pgs.id, pgs.ownerAccountId] }),
    unique('rooms_pg_number_key').on(t.pgId, t.number),
    unique('rooms_id_pg_owner_key').on(t.id, t.pgId, t.ownerAccountId),
    check('rooms_money', sql`${t.rent} > 0 and ${t.deposit} >= 0`),
  ],
).enableRLS();

/**
 * Whether a bed is occupied is worked out from its stays, so it is not stored here.
 * Blocked is the only status set by hand.
 */
export const beds = pgTable(
  'beds',
  {
    id: id(),
    ownerAccountId: uuid('owner_account_id').notNull(),
    pgId: uuid('pg_id').notNull(),
    roomId: uuid('room_id').notNull(),
    label: text('label').notNull(),
    blockedReason: text('blocked_reason'),
    blockedAt: at('blocked_at'),
    /** The day the bed last became free, for "vacant for N days". */
    vacantSince: date('vacant_since'),
    ...timestamps,
  },
  (t) => [
    foreignKey({ name: 'beds_room_fk', columns: [t.roomId, t.pgId, t.ownerAccountId], foreignColumns: [rooms.id, rooms.pgId, rooms.ownerAccountId] }),
    unique('beds_room_label_key').on(t.roomId, t.label),
    index('beds_pg_idx').on(t.pgId),
    check('beds_blocked_has_reason', sql`(${t.blockedAt} is null) = (${t.blockedReason} is null)`),
  ],
).enableRLS();

/* ---------- Access ---------- */

/** A person's role. Owners hold the whole account; every other role is for one PG. Revoked rows are kept as history. */
export const assignments = pgTable(
  'assignments',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    ownerAccountId: uuid('owner_account_id')
      .notNull()
      .references(() => ownerAccounts.id),
    pgId: uuid('pg_id'),
    role: assignmentRole('role').notNull(),
    revokedAt: at('revoked_at'),
    revokedBy: uuid('revoked_by').references(() => users.id),
    ...timestamps,
  },
  (t) => [
    foreignKey({ name: 'assignments_pg_fk', columns: [t.pgId, t.ownerAccountId], foreignColumns: [pgs.id, pgs.ownerAccountId] }),
    check('assignments_owner_has_no_pg', sql`(${t.role} = 'owner') = (${t.pgId} is null)`),
    uniqueIndex('assignments_active_owner_key')
      .on(t.userId, t.ownerAccountId)
      .where(sql`${t.pgId} is null and ${t.revokedAt} is null`),
    uniqueIndex('assignments_active_pg_role_key')
      .on(t.userId, t.pgId, t.role)
      .where(sql`${t.pgId} is not null and ${t.revokedAt} is null`),
    index('assignments_owner_idx').on(t.ownerAccountId),
    index('assignments_pg_idx').on(t.pgId),
  ],
).enableRLS();

/** Only permissions that differ from the role's default. The backend knows the names and the defaults. */
export const assignmentPermissions = pgTable(
  'assignment_permissions',
  {
    assignmentId: uuid('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    permission: text('permission').notNull(),
    allowed: boolean('allowed').notNull(),
    ...timestamps,
  },
  (t) => [primaryKey({ name: 'assignment_permissions_pkey', columns: [t.assignmentId, t.permission] })],
).enableRLS();

/** Personal, single-use links. Only the link's hash is stored, so a leaked database reveals no usable link. */
export const invitations = pgTable(
  'invitations',
  {
    id: id(),
    ownerAccountId: uuid('owner_account_id')
      .notNull()
      .references(() => ownerAccounts.id),
    role: assignmentRole('role').notNull(),
    name: text('name').notNull(),
    /** The person must join with exactly this email or mobile number. */
    contactKind: contactKind('contact_kind').notNull(),
    contactValue: text('contact_value').notNull(),
    /** Permissions that differ from the role's default, as { name: true | false }. */
    permissions: jsonb('permissions')
      .$type<Record<string, boolean>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    /** SHA-256 of the link's random value, as 64 hex characters. */
    tokenHash: text('token_hash').notNull(),
    invitedBy: uuid('invited_by')
      .notNull()
      .references(() => users.id),
    expiresAt: at('expires_at').notNull(),
    acceptedAt: at('accepted_at'),
    acceptedBy: uuid('accepted_by').references(() => users.id),
    cancelledAt: at('cancelled_at'),
    ...timestamps,
  },
  (t) => [
    unique('invitations_token_hash_key').on(t.tokenHash),
    unique('invitations_id_owner_key').on(t.id, t.ownerAccountId),
    index('invitations_owner_idx').on(t.ownerAccountId),
    check('invitations_token_hash_format', sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check('invitations_not_owner', sql`${t.role} <> 'owner'`),
    check('invitations_accepted_by', sql`(${t.acceptedAt} is null) = (${t.acceptedBy} is null)`),
    check('invitations_one_outcome', sql`${t.acceptedAt} is null or ${t.cancelledAt} is null`),
  ],
).enableRLS();

/** The PGs an invitation gives access to. */
export const invitationPgs = pgTable(
  'invitation_pgs',
  {
    invitationId: uuid('invitation_id').notNull(),
    pgId: uuid('pg_id').notNull(),
    ownerAccountId: uuid('owner_account_id').notNull(),
  },
  (t) => [
    primaryKey({ name: 'invitation_pgs_pkey', columns: [t.invitationId, t.pgId] }),
    foreignKey({ name: 'invitation_pgs_invitation_fk', columns: [t.invitationId, t.ownerAccountId], foreignColumns: [invitations.id, invitations.ownerAccountId] }).onDelete('cascade'),
    foreignKey({ name: 'invitation_pgs_pg_fk', columns: [t.pgId, t.ownerAccountId], foreignColumns: [pgs.id, pgs.ownerAccountId] }),
  ],
).enableRLS();
