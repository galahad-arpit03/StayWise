import { formatDate, formatINR, rupees, settle } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Amount } from '@/components/domain';
import { Avatar, Banner, Button, Card, Divider, EmptyState, Field, IconButton, KeyValue, Screen, Section, Text, useFeedback } from '@/components/ui';
import { creditForStay, dueBalance, today } from '@/data/logic';
import { useSessionInfo, useStore } from '@/data/store';
import type { SettlementLine } from '@/data/types';
import { colors, space } from '@/theme';

const CHECKLIST = ['Keys returned', 'Room photos taken', 'Cupboard and furniture checked', 'Access card returned'];

/** Move-out settlement (section 10.2): deposit minus deductions, shown line by line. */
export default function MoveOut() {
  const { stayId } = useLocalSearchParams<{ stayId: string }>();
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const stay = db.stays.find((s) => s.id === stayId && info.staffPgIds.includes(s.pgId));

  const unpaid = useMemo(() => (stay ? db.dues.filter((d) => d.stayId === stay.id && dueBalance(d) > 0) : []), [db.dues, stay]);
  const [lines, setLines] = useState<{ label: string; amount: string }[]>(() =>
    unpaid.length ? [{ label: 'Unpaid rent', amount: String(unpaid.reduce((s, d) => s + dueBalance(d), 0) / 100) }] : [],
  );
  const [checked, setChecked] = useState<string[]>([]);

  if (!stay || stay.status === 'closed') {
    return (
      <Screen title="Move-out" back>
        <Card>
          <EmptyState icon="exit-outline" title={stay ? 'This stay is already settled' : 'Stay not found'} />
        </Card>
      </Screen>
    );
  }

  const tenant = db.tenants.find((t) => t.id === stay.tenantId)!;
  const bed = db.beds.find((b) => b.id === stay.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const deductions: SettlementLine[] = lines
    .filter((l) => l.label.trim() && Number(l.amount) > 0)
    .map((l) => ({ label: l.label.trim(), amount: rupees(Number(l.amount)) }));
  const credit = creditForStay(db, stay);
  const result = settle(stay.deposit + credit, deductions);

  const finish = async () => {
    const ok = await confirm({
      title: 'Close this stay?',
      message: `${tenant.name}’s stay ends today, bed ${room.number}-${bed.label} becomes Vacant, and a refund of ${formatINR(result.refund)} is recorded.${result.stillDue ? ` ${formatINR(result.stillDue)} stays as a due.` : ''} The tenant can see every deduction.`,
      confirmLabel: 'Close stay and refund',
    });
    if (!ok) return;
    actions.checkOut(stay.id, deductions, today());
    toast(`Stay closed. Refund ${formatINR(result.refund)}`);
    router.replace(`/tenants/${tenant.id}`);
  };

  return (
    <Screen
      title="Move-out settlement"
      back
      maxWidth={720}
      footer={<Button label={`Close stay · Refund ${formatINR(result.refund)}`} size="lg" style={{ flex: 1 }} onPress={finish} disabled={checked.length < CHECKLIST.length} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar name={tenant.name} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong" color={colors.ink}>
            {tenant.name}
          </Text>
          <Text variant="small" color={colors.muted}>
            Room {room.number}, bed {bed.label} · {stay.to ? `leaving ${formatDate(stay.to)}` : 'no notice recorded'}
          </Text>
        </View>
      </Card>

      <Section title="Check-out checklist">
        <Card style={{ gap: space.xs }}>
          {CHECKLIST.map((c) => {
            const on = checked.includes(c);
            return (
              <Button
                key={c}
                label={c}
                variant={on ? 'soft' : 'secondary'}
                icon={on ? 'checkbox' : 'square-outline'}
                onPress={() => setChecked((x) => (on ? x.filter((y) => y !== c) : [...x, c]))}
                style={{ justifyContent: 'flex-start' }}
              />
            );
          })}
        </Card>
      </Section>

      <Section title="Deductions" action="Add line" onAction={() => setLines((l) => [...l, { label: '', amount: '' }])}>
        <Card style={{ gap: space.md }}>
          {lines.length === 0 && (
            <Text variant="body" color={colors.muted}>
              No deductions. The full deposit will be refunded.
            </Text>
          )}
          {lines.map((l, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
              <View style={{ flex: 2 }}>
                <Field
                  placeholder="e.g. Broken lock"
                  value={l.label}
                  onChangeText={(t) => setLines((x) => x.map((y, j) => (j === i ? { ...y, label: t } : y)))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  prefix="₹"
                  keyboardType="number-pad"
                  value={l.amount}
                  onChangeText={(t) => setLines((x) => x.map((y, j) => (j === i ? { ...y, amount: t.replace(/[^\d.]/g, '') } : y)))}
                />
              </View>
              <View style={{ paddingBottom: 4 }}>
                <IconButton icon="trash-outline" label="Remove line" color={colors.danger} onPress={() => setLines((x) => x.filter((_, j) => j !== i))} />
              </View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {['Electricity share', 'Deep cleaning', 'Broken lock', 'Lost key'].map((s) => (
              <Button key={s} label={`+ ${s}`} size="sm" variant="ghost" onPress={() => setLines((x) => [...x, { label: s, amount: '' }])} />
            ))}
          </View>
        </Card>
      </Section>

      <Card style={{ gap: 2 }}>
        <KeyValue label="Deposit held" value={formatINR(stay.deposit)} />
        {credit > 0 && <KeyValue label="Advance credit" value={formatINR(credit)} />}
        {deductions.map((d, i) => (
          <KeyValue key={i} label={d.label} value={`−${formatINR(d.amount)}`} tone={colors.danger} />
        ))}
        <View style={{ marginVertical: space.sm }}>
          <Divider />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h3" color={colors.ink}>
            Refund to tenant
          </Text>
          <Amount value={result.refund} size="lg" color={colors.success} />
        </View>
      </Card>
      {result.stillDue > 0 && (
        <Banner tone="danger" icon="alert-circle-outline" title={`${formatINR(result.stillDue)} more than the ${credit > 0 ? 'deposit and credit' : 'deposit'}`} message="This amount stays as a due for the tenant to pay." />
      )}
      {checked.length < CHECKLIST.length && (
        <Text variant="small" color={colors.muted} align="center">
          Tick every checklist item to close the stay.
        </Text>
      )}
    </Screen>
  );
}
