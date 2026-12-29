import { eq, sql } from 'drizzle-orm';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as s from '../src/db/schema.js';

// Always the local database (`npm run db:up`, then `npm run db:migrate`), whatever .env says,
// so these tests can never write to the cloud project.
const client = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', { prepare: false, max: 1 });
const db = drizzle(client, { schema: s });
type Tx = Parameters<Parameters<PostgresJsDatabase<typeof s>['transaction']>[0]>[0];

class Rollback extends Error {}

/** Runs a test inside a transaction and always undoes it. */
async function inTx(fn: (tx: Tx) => Promise<void>) {
  await db
    .transaction(async (tx) => {
      await fn(tx);
      throw new Rollback();
    })
    .catch((e) => {
      if (!(e instanceof Rollback)) throw e;
    });
}

/** Expects the database to refuse the query because of the named rule. */
async function refused(tx: Tx, rule: string, query: (tx: Tx) => Promise<unknown>) {
  const error = await tx.transaction((sp) => query(sp as Tx)).then(
    () => undefined,
    (e: { constraint_name?: string; cause?: { constraint_name?: string } }) => e,
  );
  expect(error, `expected ${rule} to refuse this`).toBeDefined();
  expect(error?.cause?.constraint_name ?? error?.constraint_name).toBe(rule);
}

const one = async <T>(rows: Promise<T[]>): Promise<T> => (await rows)[0];

async function makePg(tx: Tx, code = 'SR') {
  const account = await one(tx.insert(s.ownerAccounts).values({ name: 'Test account' }).returning());
  const pg = await one(
    tx.insert(s.pgs).values({ ownerAccountId: account.id, code, name: 'Test PG', area: 'Area', city: 'Bengaluru', address: 'Address' }).returning(),
  );
  const own = { ownerAccountId: account.id, pgId: pg.id };
  const room = await one(tx.insert(s.rooms).values({ ...own, floor: 1, number: '101', type: 'double', rent: 950000, deposit: 1900000 }).returning());
  const bed = await one(tx.insert(s.beds).values({ ...own, roomId: room.id, label: 'A' }).returning());
  const user = await one(tx.insert(s.users).values({ name: 'Test person' }).returning());
  return { account, pg, own, room, bed, user };
}

afterAll(() => client.end());

describe('database rules', () => {
  it('stores a PG with settings, a room and a bed', () =>
    inTx(async (tx) => {
      const { own, room, pg } = await makePg(tx);
      const settings = await one(tx.insert(s.propertySettings).values(own).returning());
      expect(settings).toMatchObject({ dueDay: 5, noticeDays: 30, lateFeeKind: 'none', rules: [] });
      expect(room.rent).toBe(950000);
      expect(pg.status).toBe('pending');
    }));

  it('refuses repeated room numbers and bed labels', () =>
    inTx(async (tx) => {
      const { own, room } = await makePg(tx);
      await refused(tx, 'rooms_pg_number_key', (q) => q.insert(s.rooms).values({ ...own, floor: 1, number: '101', type: 'single', rent: 1, deposit: 0 }));
      await refused(tx, 'beds_room_label_key', (q) => q.insert(s.beds).values({ ...own, roomId: room.id, label: 'A' }));
    }));

  it("keeps one owner's records apart from another's", () =>
    inTx(async (tx) => {
      const a = await makePg(tx);
      const b = await makePg(tx);
      await refused(tx, 'rooms_pg_fk', (q) =>
        q.insert(s.rooms).values({ ownerAccountId: a.account.id, pgId: b.pg.id, floor: 1, number: '9', type: 'single', rent: 1, deposit: 0 }),
      );
      await refused(tx, 'beds_room_fk', (q) => q.insert(s.beds).values({ ...a.own, roomId: b.room.id, label: 'Z' }));
      await refused(tx, 'assignments_pg_fk', (q) =>
        q.insert(s.assignments).values({ userId: a.user.id, ownerAccountId: a.account.id, pgId: b.pg.id, role: 'manager' }),
      );
    }));

  it('checks rent settings', () =>
    inTx(async (tx) => {
      const { own } = await makePg(tx);
      await refused(tx, 'property_settings_due_day', (q) => q.insert(s.propertySettings).values({ ...own, dueDay: 31 }));
      await refused(tx, 'property_settings_late_fee', (q) => q.insert(s.propertySettings).values({ ...own, lateFeeKind: 'per_day', lateFeeAmount: 5000 }));
    }));

  it('needs a reason to block a bed', () =>
    inTx(async (tx) => {
      const { bed } = await makePg(tx);
      await refused(tx, 'beds_blocked_has_reason', (q) => q.update(s.beds).set({ blockedAt: new Date() }).where(eq(s.beds.id, bed.id)));
      await tx.update(s.beds).set({ blockedAt: new Date(), blockedReason: 'Repair' }).where(eq(s.beds.id, bed.id));
    }));

  it('lets one person hold several roles, but not the same active role twice', () =>
    inTx(async (tx) => {
      const { own, user, account } = await makePg(tx);
      const owner = { userId: user.id, ownerAccountId: account.id, role: 'owner' as const };
      const manager = { ...own, userId: user.id, role: 'manager' as const };
      await tx.insert(s.assignments).values([owner, manager]);
      await refused(tx, 'assignments_active_owner_key', (q) => q.insert(s.assignments).values(owner));
      await refused(tx, 'assignments_active_pg_role_key', (q) => q.insert(s.assignments).values(manager));
      await refused(tx, 'assignments_owner_has_no_pg', (q) => q.insert(s.assignments).values({ ...own, userId: user.id, role: 'owner' }));
      // After access is removed, the person can be given the role again.
      await tx.update(s.assignments).set({ revokedAt: new Date() }).where(eq(s.assignments.role, 'manager'));
      await tx.insert(s.assignments).values(manager);
    }));

  it('lets only one person verify a contact', () =>
    inTx(async (tx) => {
      const [a, b] = await tx.insert(s.users).values([{ name: 'A' }, { name: 'B' }]).returning();
      const phone = { kind: 'phone' as const, value: '+919876543210' };
      await tx.insert(s.contacts).values([{ ...phone, userId: a.id, verifiedAt: new Date() }, { ...phone, userId: b.id }]);
      await refused(tx, 'contacts_verified_value_key', (q) => q.update(s.contacts).set({ verifiedAt: new Date() }).where(eq(s.contacts.userId, b.id)));
      await refused(tx, 'contacts_value_format', (q) => q.insert(s.contacts).values({ userId: a.id, kind: 'phone', value: '98765 43210' }));
      await refused(tx, 'contacts_value_format', (q) => q.insert(s.contacts).values({ userId: a.id, kind: 'email', value: 'Name@Example.com' }));
    }));

  it('checks invitations', () =>
    inTx(async (tx) => {
      const { own, user, account } = await makePg(tx);
      const other = await makePg(tx);
      const base = {
        ownerAccountId: account.id,
        role: 'manager' as const,
        name: 'New manager',
        contactKind: 'email' as const,
        contactValue: 'manager@example.com',
        tokenHash: 'a'.repeat(64),
        invitedBy: user.id,
        expiresAt: new Date(Date.now() + 3 * 86_400_000),
      };
      const inv = await one(tx.insert(s.invitations).values(base).returning());
      expect(inv.permissions).toEqual({});
      await tx.insert(s.invitationPgs).values({ ...own, invitationId: inv.id });
      await refused(tx, 'invitation_pgs_pg_fk', (q) =>
        q.insert(s.invitationPgs).values({ invitationId: inv.id, ownerAccountId: account.id, pgId: other.pg.id }),
      );
      await refused(tx, 'invitations_token_hash_key', (q) => q.insert(s.invitations).values(base));
      await refused(tx, 'invitations_token_hash_format', (q) => q.insert(s.invitations).values({ ...base, tokenHash: 'plain-token' }));
      await refused(tx, 'invitations_not_owner', (q) => q.insert(s.invitations).values({ ...base, tokenHash: 'b'.repeat(64), role: 'owner' }));
      await refused(tx, 'invitations_one_outcome', (q) =>
        q.update(s.invitations).set({ acceptedAt: new Date(), acceptedBy: user.id, cancelledAt: new Date() }).where(eq(s.invitations.id, inv.id)),
      );
    }));

  it('has row-level security on for every table', async () => {
    const open = await db.execute(sql`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`);
    expect([...open]).toEqual([]);
  });

  it("hides every table from Supabase's public web API role", () =>
    inTx(async (tx) => {
      await makePg(tx);
      for (const role of ['anon', 'authenticated']) {
        await tx.execute(sql.raw(`set local role ${role}`));
        // Either the role may not read the table at all, or it sees no rows.
        const rows = await tx.transaction((q) => q.execute(sql`select * from pgs`)).catch((e) => {
          expect((e.cause ?? e).code).toBe('42501');
          return [];
        });
        expect([...rows]).toEqual([]);
        await tx.execute(sql`reset role`);
      }
    }));
});
