import { addMonths, formatDate, formatINR, formatMonth, monthKey, rupees } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Amount, DueRow, PaymentRow } from '@/components/domain';
import { ContextSwitcher, NotificationBell } from '@/components/shell';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Chips,
  EmptyState,
  Field,
  KeyValue,
  List,
  ListItem,
  Progress,
  Screen,
  Section,
  Segmented,
  Sheet,
  Text,
  useFeedback,
  useIsWide,
} from '@/components/ui';
import { dueBalance, dueStatus, today } from '@/data/logic';
import { cashPositions, moneySummary } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { DueStatus, Payment } from '@/data/types';
import { handoverStatusMeta } from '@/lib/labels';
import { colors, space } from '@/theme';

type Tab = 'dues' | 'confirm' | 'payments' | 'cash' | 'deposits';
type DueFilter = 'all' | DueStatus;

export default function Money() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const params = useLocalSearchParams<{ tab?: Tab; filter?: DueFilter }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'dues');
  // Links such as /money?tab=cash must switch the tab even when this screen is already open.
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab]);
  const wide = useIsWide();
  const submitted = db.payments.filter((p) => info.pgIds.includes(p.pgId) && p.status === 'submitted');

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'dues', label: 'Dues' },
    { value: 'confirm', label: 'To confirm', count: submitted.length },
    { value: 'payments', label: 'Payments' },
    { value: 'cash', label: 'Cash' },
    ...(info.isOwner ? [{ value: 'deposits' as Tab, label: 'Deposits' }] : []),
  ];

  return (
    <Screen
      eyebrow={<ContextSwitcher />}
      title="Money"
      subtitle="Rent goes straight to the owner by UPI or cash. StayWise never holds it."
      actions={
        <>
          <NotificationBell />
          <Button label="Record payment" icon="add" size="sm" onPress={() => router.push('/money/record')} />
        </>
      }>
      {wide ? (
        <View style={{ maxWidth: 640 }}>
          <Segmented value={tab} onChange={setTab} options={tabs} />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ minWidth: 520 }}>
            <Segmented value={tab} onChange={setTab} options={tabs} />
          </View>
        </ScrollView>
      )}
      {tab === 'dues' && <DuesTab initialFilter={params.filter} />}
      {tab === 'confirm' && <ConfirmTab payments={submitted} />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'cash' && <CashTab />}
      {tab === 'deposits' && info.isOwner && <DepositsTab />}
    </Screen>
  );
}

/* ---------- Dues ---------- */

function DuesTab({ initialFilter }: { initialFilter?: DueFilter }) {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const now = today();
  const months = [0, 1, 2, 3].map((n) => monthKey(addMonths(`${monthKey(now)}-01`, -n)));
  const [month, setMonth] = useState(months[0]);
  const [filter, setFilter] = useState<DueFilter>(initialFilter ?? 'all');
  useEffect(() => {
    if (initialFilter) setFilter(initialFilter);
  }, [initialFilter]);
  const summary = moneySummary(db, info.pgIds, month);

  const dues = useMemo(
    () =>
      db.dues
        .filter((d) => info.pgIds.includes(d.pgId) && (d.month === month || (filter === 'late' && dueStatus(d, now) === 'late')))
        .filter((d) => filter === 'all' || dueStatus(d, now) === filter),
    [db.dues, info.pgIds, month, filter, now],
  );
  const counts = (st: DueStatus) => db.dues.filter((d) => info.pgIds.includes(d.pgId) && d.month === month && dueStatus(d, now) === st).length;
  const sorted = [...dues].sort((a, b) => {
    const order: Record<DueStatus, number> = { late: 0, part: 1, pending: 2, paid: 3, waived: 4 };
    return order[dueStatus(a, now)] - order[dueStatus(b, now)] || dueBalance(b) - dueBalance(a);
  });

  return (
    <>
      <Chips value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: formatMonth(m, true) }))} />
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xl }}>
          <Metric label="Expected" value={formatINR(summary.expected)} />
          <Metric label="Collected" value={formatINR(summary.collected)} color={colors.success} />
          <Metric label="Still due" value={formatINR(summary.pending)} color={summary.pending ? colors.danger : colors.ink} />
        </View>
        <Progress value={summary.rate} tone="success" />
      </Card>
      <Chips<DueFilter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'late', label: 'Late', count: counts('late') },
          { value: 'part', label: 'Part-paid', count: counts('part') },
          { value: 'pending', label: 'Pending', count: counts('pending') },
          { value: 'paid', label: 'Paid', count: counts('paid') },
        ]}
      />
      {sorted.length === 0 ? (
        <Card>
          <EmptyState icon="checkmark-done-outline" title="Nothing here" message="No dues match this filter." />
        </Card>
      ) : (
        <List>
          {sorted.map((d, i) => (
            <DueRow
              key={d.id}
              due={d}
              tenant={db.tenants.find((t) => t.id === d.tenantId)}
              upiPending={db.payments.some((p) => p.stayId === d.stayId && p.status === 'submitted')}
              last={i === sorted.length - 1}
              onPress={() => (dueBalance(d) > 0 ? router.push(`/money/record?stay=${d.stayId}&due=${d.id}`) : router.push(`/tenants/${d.tenantId}`))}
            />
          ))}
        </List>
      )}
    </>
  );
}

function Metric({ label, value, color = colors.ink }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ minWidth: 120 }}>
      <Text variant="small" color={colors.muted}>
        {label}
      </Text>
      <Text variant="h2" color={color} tabular>
        {value}
      </Text>
    </View>
  );
}

/* ---------- UPI to confirm ---------- */

function ConfirmTab({ payments }: { payments: Payment[] }) {
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const [rejecting, setRejecting] = useState<Payment | null>(null);
  const [reason, setReason] = useState('');

  if (!payments.length) {
    return (
      <Card>
        <EmptyState icon="checkmark-done-circle-outline" title="No payments to confirm" message="When a tenant reports a UPI payment, it appears here until you check your bank." />
      </Card>
    );
  }

  return (
    <>
      <Banner
        tone="warning"
        icon="shield-checkmark-outline"
        title="Check your bank before confirming"
        message="A UPI payment counts only after someone who can see the receiving account confirms it."
      />
      {payments.map((p) => {
        const tenant = db.tenants.find((t) => t.id === p.tenantId)!;
        const stay = db.stays.find((s) => s.id === p.stayId)!;
        const bed = db.beds.find((b) => b.id === stay.bedId)!;
        const room = db.rooms.find((r) => r.id === bed.roomId)!;
        return (
          <Card key={p.id} style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Avatar name={tenant.name} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" color={colors.ink}>
                  {tenant.name}
                </Text>
                <Text variant="small" color={colors.muted}>
                  Room {room.number} · {formatDate(p.date)}
                </Text>
              </View>
              <Amount value={p.amount} size="lg" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surfaceAlt, padding: space.md, borderRadius: 10 }}>
              <Text variant="small" color={colors.muted}>
                UPI reference
              </Text>
              <Text variant="bodyStrong" color={colors.ink} style={{ letterSpacing: 1, flex: 1, textAlign: 'right' }} selectable>
                {p.reference}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button label="Not received" variant="secondary" style={{ flex: 1 }} onPress={() => setRejecting(p)} />
              <Button
                label="Confirm"
                icon="checkmark"
                style={{ flex: 1 }}
                onPress={async () => {
                  const ok = await confirm({
                    title: `Confirm ${formatINR(p.amount)}?`,
                    message: `Only confirm if you can see ${formatINR(p.amount)} with reference ${p.reference} in your bank account. A receipt will be sent to ${tenant.name}, and this cannot be undone.`,
                    confirmLabel: 'Yes, I received it',
                  });
                  if (ok) {
                    actions.confirmPayment(p.id);
                    toast(`Payment confirmed. Receipt sent to ${tenant.name.split(' ')[0]}`);
                  }
                }}
              />
            </View>
          </Card>
        );
      })}
      <Sheet
        visible={!!rejecting}
        onClose={() => setRejecting(null)}
        title="Payment not received"
        footer={
          <Button
            label="Reject payment"
            variant="danger"
            style={{ flex: 1 }}
            disabled={!reason.trim()}
            onPress={() => {
              if (!rejecting) return;
              actions.rejectPayment(rejecting.id, reason.trim());
              toast('Payment rejected. The tenant has been told why.', 'warning');
              setRejecting(null);
              setReason('');
            }}
          />
        }>
        <Text variant="body" color={colors.muted}>
          The tenant will be told the reason and can submit the payment again.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {['Not in the bank account', 'Amount does not match', 'Wrong reference number'].map((r) => (
            <Button key={r} label={r} size="sm" variant={reason === r ? 'primary' : 'secondary'} onPress={() => setReason(r)} />
          ))}
        </View>
        <Field label="Reason" value={reason} onChangeText={setReason} placeholder="Tell the tenant what is wrong" />
      </Sheet>
    </>
  );
}

/* ---------- Payments ---------- */

function PaymentsTab() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<'all' | 'cash' | 'upi'>('all');
  const list = db.payments
    .filter((p) => info.pgIds.includes(p.pgId) && p.status !== 'submitted')
    .filter((p) => mode === 'all' || p.mode === mode)
    .filter((p) => {
      if (!q) return true;
      const t = db.tenants.find((x) => x.id === p.tenantId);
      return t?.name.toLowerCase().includes(q.toLowerCase()) || p.receiptNo?.toLowerCase().includes(q.toLowerCase()) || p.reference?.includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || (b.receiptNo ?? '').localeCompare(a.receiptNo ?? ''))
    .slice(0, 60);
  return (
    <>
      <Field icon="search" placeholder="Search name, receipt or UPI reference" value={q} onChangeText={setQ} />
      <Chips
        value={mode}
        onChange={setMode}
        options={[
          { value: 'all', label: 'All' },
          { value: 'upi', label: 'UPI' },
          { value: 'cash', label: 'Cash' },
        ]}
      />
      {list.length ? (
        <List>
          {list.map((p, i) => (
            <PaymentRow key={p.id} payment={p} tenant={db.tenants.find((t) => t.id === p.tenantId)} last={i === list.length - 1} onPress={() => router.push(`/receipt/${p.id}`)} />
          ))}
        </List>
      ) : (
        <Card>
          <EmptyState icon="receipt-outline" title="No payments found" />
        </Card>
      )}
    </>
  );
}

/* ---------- Cash and handovers ---------- */

function CashTab() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const positions = cashPositions(db, info.pgIds).filter((p) => info.isOwner || p.managerId === info.user.id);
  const handovers = db.handovers
    .filter((h) => info.pgIds.includes(h.pgId) && (info.isOwner || h.managerId === info.user.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  const [handoverPg, setHandoverPg] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const myPositions = positions.filter((p) => p.managerId === info.user.id);
  const target = myPositions.find((p) => p.pg.id === handoverPg);
  const available = target ? Math.max(target.holding - target.pendingHandover, 0) : 0;
  const tooMuch = rupees(Number(amount) || 0) > available;

  return (
    <>
      <Text variant="body" color={colors.muted}>
        Cash with a manager = cash collected − handovers the owner has confirmed. UPI goes straight to the owner, so it is not counted here.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {positions.map((p) => (
          <Card key={`${p.pg.id}-${p.managerId}`} style={{ flex: 1, minWidth: 260, gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Avatar name={p.managerName} size={36} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" color={colors.ink}>
                  {p.managerName}
                </Text>
                <Text variant="small" color={colors.muted}>
                  {p.pg.name}
                </Text>
              </View>
            </View>
            <View>
              <Text variant="small" color={colors.muted}>
                Cash still with {p.managerId === info.user.id ? 'you' : 'manager'}
              </Text>
              <Amount value={p.holding} size="lg" color={p.holding > 0 ? colors.warning : colors.ink} />
            </View>
            <View style={{ gap: 2 }}>
              <KeyValue label="Cash collected" value={formatINR(p.collected)} />
              <KeyValue label="Handed over (confirmed)" value={`−${formatINR(p.handedOver)}`} />
              {p.pendingHandover > 0 && <KeyValue label="Waiting for owner" value={formatINR(p.pendingHandover)} tone={colors.warning} />}
            </View>
            {p.managerId === info.user.id && p.holding - p.pendingHandover > 0 && (
              <Button
                label="Record handover"
                icon="swap-horizontal-outline"
                variant="soft"
                onPress={() => {
                  setHandoverPg(p.pg.id);
                  setAmount(String(Math.floor((p.holding - p.pendingHandover) / 100)));
                }}
              />
            )}
          </Card>
        ))}
        {!positions.length && (
          <Card style={{ flex: 1 }}>
            <EmptyState icon="cash-outline" title="No cash collected yet" />
          </Card>
        )}
      </View>

      <Section title="Handovers">
        {handovers.length ? (
          <List>
            {handovers.map((h, i) => {
              const m = handoverStatusMeta[h.status];
              const manager = db.users.find((u) => u.id === h.managerId)?.name ?? 'Manager';
              const pg = db.pgs.find((p) => p.id === h.pgId)!;
              return (
                <ListItem
                  key={h.id}
                  icon="swap-horizontal-outline"
                  iconTone={m.tone}
                  title={`${formatINR(h.amount)} from ${manager}`}
                  subtitle={`${pg.name} · ${formatDate(h.date)}${h.note ? ` · ${h.note}` : ''}`}
                  meta={
                    <View style={{ marginTop: 4 }}>
                      <Badge label={m.label} tone={m.tone} />
                    </View>
                  }
                  right={
                    info.isOwner && h.status === 'recorded' ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Button
                          label="Dispute"
                          size="sm"
                          variant="secondary"
                          onPress={async () => {
                            const ok = await confirm({
                              title: 'Mark as disputed?',
                              message: `Use this if you did not receive ${formatINR(h.amount)}. ${manager} will see it as disputed.`,
                              confirmLabel: 'Dispute',
                              destructive: true,
                            });
                            if (ok) {
                              actions.disputeHandover(h.id, 'Amount not received in full');
                              toast('Handover disputed', 'warning');
                            }
                          }}
                        />
                        <Button
                          label="Confirm"
                          size="sm"
                          onPress={async () => {
                            const ok = await confirm({
                              title: `Confirm ${formatINR(h.amount)}?`,
                              message: `Confirm only if you received ${formatINR(h.amount)} in cash from ${manager}. It will be taken off the cash they hold.`,
                              confirmLabel: 'I received it',
                            });
                            if (ok) {
                              actions.confirmHandover(h.id);
                              toast('Handover confirmed');
                            }
                          }}
                        />
                      </View>
                    ) : undefined
                  }
                  last={i === handovers.length - 1}
                />
              );
            })}
          </List>
        ) : (
          <Card>
            <EmptyState icon="swap-horizontal-outline" title="No handovers yet" />
          </Card>
        )}
      </Section>

      <Sheet
        visible={!!handoverPg}
        onClose={() => setHandoverPg(null)}
        title="Record cash handover"
        footer={
          <Button
            label="Record handover"
            style={{ flex: 1 }}
            disabled={!Number(amount) || tooMuch}
            onPress={() => {
              if (!actions.recordHandover(handoverPg!, rupees(Number(amount)), note || undefined)) {
                toast('You cannot hand over more cash than you hold.', 'danger');
                return;
              }
              toast('Handover recorded. The owner will confirm it.');
              setHandoverPg(null);
              setNote('');
            }}
          />
        }>
        <Text variant="body" color={colors.muted}>
          It counts only after the owner confirms they received the cash.
        </Text>
        {myPositions.length > 0 && (
          <Text variant="small" color={colors.muted}>
            Cash you can hand over: {formatINR(available)}
          </Text>
        )}
        <Field
          label="Amount"
          prefix="₹"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
          error={handoverPg && tooMuch ? `You can hand over up to ${formatINR(available)}.` : undefined}
        />
        <Field label="Note (optional)" placeholder="e.g. Handed over at the office" value={note} onChangeText={setNote} />
      </Sheet>
    </>
  );
}

/* ---------- Deposits ---------- */

function DepositsTab() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const summary = moneySummary(db, info.pgIds);
  const stays = db.stays.filter((s) => info.pgIds.includes(s.pgId) && (s.status === 'active' || s.status === 'notice')).sort((a, b) => b.deposit - a.deposit);
  const refunded = db.stays.filter((s) => info.pgIds.includes(s.pgId) && s.settlement);
  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text variant="small" color={colors.muted}>
          Deposits held now
        </Text>
        <Amount value={summary.depositsHeld} size="xl" />
        <Text variant="small" color={colors.muted}>
          This money belongs to tenants and is returned at move-out. It is never counted as income.
        </Text>
      </Card>
      <Section title={`Held for ${stays.length} tenants`}>
        <List>
          {stays.map((s, i) => {
            const t = db.tenants.find((x) => x.id === s.tenantId)!;
            const bed = db.beds.find((b) => b.id === s.bedId)!;
            const room = db.rooms.find((r) => r.id === bed.roomId)!;
            return (
              <ListItem
                key={s.id}
                left={<Avatar name={t.name} size={36} />}
                title={t.name}
                subtitle={`Room ${room.number} · since ${formatDate(s.from)}`}
                right={<Amount value={s.deposit} size="sm" />}
                onPress={() => router.push(`/tenants/${t.id}`)}
                last={i === stays.length - 1}
              />
            );
          })}
        </List>
      </Section>
      {refunded.length > 0 && (
        <Section title="Refunded">
          <List>
            {refunded.map((s, i) => {
              const t = db.tenants.find((x) => x.id === s.tenantId)!;
              return (
                <ListItem
                  key={s.id}
                  icon="return-down-back-outline"
                  iconTone="success"
                  title={t.name}
                  subtitle={`Settled ${formatDate(s.settlement!.settledOn)}`}
                  right={<Amount value={s.settlement!.refund} size="sm" color={colors.success} />}
                  last={i === refunded.length - 1}
                />
              );
            })}
          </List>
        </Section>
      )}
    </>
  );
}
