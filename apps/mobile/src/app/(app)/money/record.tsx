import { formatINR, rupees, toRupees } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Amount } from '@/components/domain';
import { Avatar, Banner, Button, Card, ChoiceList, Field, Icon, List, ListItem, Screen, Section, Text, useFeedback } from '@/components/ui';
import { allocate, dueBalance, dueStatus } from '@/data/logic';
import { tenantRows } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { PaymentMode } from '@/data/types';
import { dueStatusMeta } from '@/lib/labels';
import { colors, space } from '@/theme';

export default function RecordPayment() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast, confirm } = useFeedback();
  const params = useLocalSearchParams<{ stay?: string; due?: string }>();
  const [stayId, setStayId] = useState<string | undefined>(params.stay);
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<PaymentMode>('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');

  const rows = useMemo(
    () => tenantRows(db, info.pgIds).filter((r) => r.stay.status === 'active' || r.stay.status === 'notice' || ((r.stay.status === 'reserved' || r.stay.status === 'closed') && r.balance > 0)),
    [db, info.pgIds],
  );
  const row = rows.find((r) => r.stay.id === stayId);
  const openDues = row ? db.dues.filter((d) => d.stayId === row.stay.id && dueBalance(d) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : [];
  const preferred = openDues.find((d) => d.id === params.due);
  const [amount, setAmount] = useState(() => {
    const d = params.due ? db.dues.find((x) => x.id === params.due) : undefined;
    return d ? String(toRupees(dueBalance(d))) : '';
  });

  const amountPaise = rupees(Number(amount) || 0);
  const { allocations, credit } = allocate(openDues, amountPaise, preferred?.id);
  const refUsed = mode === 'upi' && reference.length >= 6 && actions.isReferenceUsed(reference);
  const canSave = row && amountPaise > 0 && (mode === 'cash' || (reference.length >= 6 && !refUsed));

  const save = async () => {
    if (!row || !canSave) return;
    const ok = await confirm({
      title: `Record ${formatINR(amountPaise)} ${mode === 'cash' ? 'in cash' : 'by UPI'}?`,
      message: `A receipt will be sent to ${row.tenant.name} straight away. A recorded payment cannot be edited; a mistake is fixed with a reversal.`,
      confirmLabel: 'Record payment',
    });
    if (!ok) return;
    actions.recordPayment({ stayId: row.stay.id, amount: amountPaise, mode, reference: mode === 'upi' ? reference : undefined, note: note || undefined, dueId: preferred?.id });
    toast(`Payment recorded. Receipt sent to ${row.tenant.name.split(' ')[0]}`);
    router.back();
  };

  if (!row) {
    const list = rows
      .filter((r) => !q || r.tenant.name.toLowerCase().includes(q.toLowerCase()) || r.room.number.includes(q))
      .sort((a, b) => b.balance - a.balance);
    return (
      <Screen title="Record payment" subtitle="Who paid?" back maxWidth={720}>
        <Field icon="search" placeholder="Search by name or room" value={q} onChangeText={setQ} autoFocus />
        <List>
          {list.map((r, i) => (
            <ListItem
              key={r.stay.id}
              left={<Avatar name={r.tenant.name} />}
              title={r.tenant.name}
              subtitle={`${info.pgIds.length > 1 ? `${r.pg.name} · ` : ''}Room ${r.room.number} · Bed ${r.bed.label}`}
              right={r.balance > 0 ? <Amount value={r.balance} size="sm" color={r.worst === 'late' ? colors.danger : colors.ink} /> : <Text variant="small" color={colors.success}>All paid</Text>}
              onPress={() => {
                setStayId(r.stay.id);
                setAmount(r.balance > 0 ? String(toRupees(r.balance)) : String(toRupees(r.stay.rent)));
              }}
              last={i === list.length - 1}
            />
          ))}
        </List>
      </Screen>
    );
  }

  return (
    <Screen
      title="Record payment"
      back
      maxWidth={720}
      footer={<Button label={`Record ${amountPaise ? formatINR(amountPaise) : 'payment'}`} size="lg" icon="checkmark" style={{ flex: 1 }} disabled={!canSave} onPress={save} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar name={row.tenant.name} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" color={colors.ink}>
            {row.tenant.name}
          </Text>
          <Text variant="small" color={colors.muted}>
            {row.pg.name} · Room {row.room.number}
          </Text>
        </View>
        {!params.stay && <Button label="Change" size="sm" variant="ghost" onPress={() => setStayId(undefined)} />}
      </Card>

      <Section title="Open dues">
        {openDues.length ? (
          <List>
            {openDues.map((d, i) => {
              const st = dueStatusMeta[dueStatus(d)];
              const alloc = allocations.find((a) => a.dueId === d.id);
              return (
                <ListItem
                  key={d.id}
                  icon={alloc && alloc.amount >= dueBalance(d) ? 'checkmark-circle' : 'ellipse-outline'}
                  iconTone={alloc ? 'success' : 'neutral'}
                  title={d.label}
                  subtitle={`${st.label}${alloc ? ` · ${formatINR(alloc.amount)} from this payment` : ''}`}
                  right={<Amount value={dueBalance(d)} size="sm" color={dueStatus(d) === 'late' ? colors.danger : colors.ink} />}
                  last={i === openDues.length - 1}
                />
              );
            })}
          </List>
        ) : (
          <Card>
            <Text variant="body" color={colors.muted}>
              No open dues. Any amount you record becomes advance credit.
            </Text>
          </Card>
        )}
      </Section>

      <Card style={{ gap: space.lg }}>
        <Field label="Amount received" prefix="₹" keyboardType="number-pad" value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ''))} style={{ fontSize: 22 }} />
        <View style={{ gap: 6 }}>
          <Text variant="smallStrong" color={colors.ink}>
            How was it paid?
          </Text>
          <ChoiceList<PaymentMode>
            value={mode}
            onChange={setMode}
            columns={2}
            options={[
              { value: 'cash', label: 'Cash', description: 'Counts as cash you hold', icon: 'cash-outline' },
              { value: 'upi', label: 'UPI', description: 'Already in the bank', icon: 'phone-portrait-outline' },
            ]}
          />
        </View>
        {mode === 'upi' && (
          <Field
            label="UPI reference number"
            keyboardType="number-pad"
            placeholder="12-digit UTR"
            value={reference}
            onChangeText={(t) => setReference(t.replace(/\D/g, '').slice(0, 12))}
            error={refUsed ? 'This reference number has already been used.' : undefined}
            hint="The same reference cannot be used twice."
          />
        )}
        <Field label="Note (optional)" placeholder="e.g. Paid at the reception" value={note} onChangeText={setNote} />
      </Card>

      {amountPaise > 0 && (
        <Banner
          tone={credit > 0 ? 'info' : 'success'}
          icon={credit > 0 ? 'information-circle-outline' : 'checkmark-circle-outline'}
          title={credit > 0 ? `${formatINR(credit)} more than the dues` : 'Oldest dues are cleared first'}
          message={credit > 0 ? 'The extra amount is kept as credit for the next rent.' : `${allocations.length} due${allocations.length === 1 ? '' : 's'} will be paid by this amount.`}
        />
      )}
      {mode === 'cash' && (
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <Icon name="notifications-outline" size={18} color={colors.muted} />
          <Text variant="small" color={colors.muted} style={{ flex: 1 }}>
            The tenant gets a notification and receipt at once, so every cash payment is on record.
          </Text>
        </View>
      )}
    </Screen>
  );
}
