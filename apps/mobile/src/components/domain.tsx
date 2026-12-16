import { formatDate, formatINR, type Paise } from '@staywise/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { dueStatus } from '@/data/logic';
import type { BedView, TenantRow } from '@/data/selectors';
import type { Due, Payment, Tenant } from '@/data/types';
import { bedStatusMeta, dueStatusMeta, paymentStatusMeta, stayStatusMeta } from '@/lib/labels';
import { colors, font, radius, space, tones } from '@/theme';
import { Avatar, Badge, Icon, ListItem, Text } from './ui';

export function Amount({ value, size = 'md', color = colors.ink }: { value: Paise; size?: 'sm' | 'md' | 'lg' | 'xl'; color?: string }) {
  const s = { sm: 14, md: 16, lg: 22, xl: 34 }[size];
  return (
    <Text
      style={{ fontFamily: size === 'sm' ? font.semibold : font.bold, fontSize: s, lineHeight: s * 1.25, letterSpacing: size === 'xl' ? -0.8 : 0, fontVariant: ['tabular-nums'] }}
      color={color}>
      {formatINR(value)}
    </Text>
  );
}

export function TenantListItem({ row, last, showPg }: { row: TenantRow; last?: boolean; showPg?: boolean }) {
  const due = dueStatusMeta[row.worst];
  const stay = stayStatusMeta[row.stay.status];
  return (
    <ListItem
      left={<Avatar name={row.tenant.name} />}
      title={row.tenant.name}
      subtitle={`${showPg ? `${row.pg.name} · ` : ''}Room ${row.room.number} · Bed ${row.bed.label}`}
      meta={
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
          {row.stay.status !== 'active' && <Badge label={stay.label} tone={stay.tone} />}
          {row.stay.status !== 'reserved' && row.stay.status !== 'closed' && <Badge label={due.label} tone={due.tone} />}
        </View>
      }
      right={
        row.balance > 0 ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Amount value={row.balance} size="sm" color={row.worst === 'late' ? colors.danger : colors.ink} />
            <Text variant="caption" color={colors.subtle}>
              DUE
            </Text>
          </View>
        ) : undefined
      }
      onPress={() => router.push(`/tenants/${row.tenant.id}`)}
      last={last}
    />
  );
}

export function DueRow({ due, last, onPress, tenant, upiPending }: { due: Due; last?: boolean; onPress?: () => void; tenant?: Tenant; upiPending?: boolean }) {
  const st = dueStatus(due);
  const meta = dueStatusMeta[st];
  return (
    <ListItem
      icon={due.kind === 'deposit' ? 'shield-outline' : 'calendar-outline'}
      iconTone={meta.tone === 'neutral' ? 'brand' : meta.tone}
      title={tenant ? tenant.name : due.label}
      subtitle={tenant ? due.label : `Due ${formatDate(due.dueDate)}${due.paid > 0 && due.paid < due.amount ? ` · ${formatINR(due.paid)} paid` : ''}`}
      meta={
        <View style={{ marginTop: 4, flexDirection: 'row', gap: 6 }}>
          <Badge label={meta.label} tone={meta.tone} />
          {upiPending && st !== 'paid' && <Badge label="UPI to confirm" tone="warning" icon="time-outline" />}
        </View>
      }
      right={
        <View style={{ alignItems: 'flex-end' }}>
          <Amount value={st === 'paid' || st === 'waived' ? due.amount : due.amount - due.paid} size="sm" color={st === 'late' ? colors.danger : colors.ink} />
          {st !== 'paid' && st !== 'waived' && due.paid > 0 && (
            <Text variant="small" color={colors.muted}>
              of {formatINR(due.amount)}
            </Text>
          )}
        </View>
      }
      onPress={onPress}
      chevron={!!onPress}
      last={last}
    />
  );
}

export function PaymentRow({ payment, tenant, last, onPress }: { payment: Payment; tenant?: Tenant; last?: boolean; onPress?: () => void }) {
  const meta = paymentStatusMeta[payment.status];
  return (
    <ListItem
      icon={payment.mode === 'cash' ? 'cash-outline' : 'phone-portrait-outline'}
      iconTone={payment.status === 'confirmed' ? 'success' : meta.tone}
      title={tenant?.name ?? (payment.mode === 'cash' ? 'Cash payment' : 'UPI payment')}
      subtitle={`${formatDate(payment.date)} · ${payment.mode === 'cash' ? 'Cash' : 'UPI'}${payment.receiptNo ? ` · ${payment.receiptNo}` : ''}`}
      meta={payment.status !== 'confirmed' ? <View style={{ marginTop: 4 }}><Badge label={meta.label} tone={meta.tone} /></View> : undefined}
      right={<Amount value={payment.amount} size="sm" color={payment.status === 'rejected' ? colors.subtle : colors.ink} />}
      onPress={onPress}
      last={last}
    />
  );
}

/** One bed in the bed map. Colour and a word both show the status. */
export function BedTile({ view, onPress, compact }: { view: BedView; onPress?: () => void; compact?: boolean }) {
  const meta = bedStatusMeta[view.status];
  const t = tones[meta.tone];
  const sub =
    view.status === 'vacant'
      ? view.vacantDays > 0
        ? `${view.vacantDays}d vacant`
        : 'Ready'
      : view.status === 'blocked'
        ? 'Not for rent'
        : (view.tenant?.name.split(' ')[0] ?? '');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Bed ${view.bed.label}, ${meta.label}${view.tenant ? `, ${view.tenant.name}` : ''}`}
      style={({ pressed }) => [
        styles.bed,
        { backgroundColor: t.bg, borderColor: pressed ? t.fg : 'transparent' },
        view.status === 'vacant' && { borderColor: pressed ? t.fg : t.fg + '55', borderStyle: 'dashed' },
        compact && { minWidth: 84, padding: 8 },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="smallStrong" color={t.fg}>
          {view.bed.label}
        </Text>
        <Icon name={meta.icon} size={14} color={t.fg} />
      </View>
      <Text variant="caption" color={t.fg} numberOfLines={1}>
        {meta.label.toUpperCase()}
      </Text>
      <Text variant="small" color={colors.text} numberOfLines={1}>
        {sub}
      </Text>
    </Pressable>
  );
}

export function Legend() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {(Object.keys(bedStatusMeta) as (keyof typeof bedStatusMeta)[]).map((k) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: tones[bedStatusMeta[k].tone].fg }} />
          <Text variant="small" color={colors.muted}>
            {bedStatusMeta[k].label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bed: {
    flex: 1,
    minWidth: 88,
    maxWidth: 160,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 2,
  },
});
