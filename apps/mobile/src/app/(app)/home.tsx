import { addMonths, daysBetween, formatDate, formatINR, monthKey } from '@staywise/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Amount } from '@/components/domain';
import { NotificationBell } from '@/components/shell';
import { Badge, Button, Card, EmptyState, Icon, Screen, Section, Text, type IconName } from '@/components/ui';
import { dueBalance, dueDateFor, dueStatus, today } from '@/data/logic';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { complaintStatusMeta, firstName, greeting, stayStatusMeta } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

export default function TenantHome() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const stay = info.tenantId ? tenantStay(db, info.tenantId) : undefined;

  if (!stay) {
    return (
      <Screen title={`${greeting()}, ${firstName(info.user.name)}`}>
        <Card>
          <EmptyState icon="home-outline" title="No stay yet" message="When a PG adds you, your bed and rent will show here." />
        </Card>
      </Screen>
    );
  }

  const now = today();
  const pg = db.pgs.find((p) => p.id === stay.pgId)!;
  const bed = db.beds.find((b) => b.id === stay.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const open = db.dues.filter((d) => d.stayId === stay.id && dueBalance(d) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const balance = open.reduce((s, d) => s + dueBalance(d), 0);
  const late = open.some((d) => dueStatus(d, now) === 'late');
  const oldest = open[0];
  const pendingUpi = db.payments.filter((p) => p.stayId === stay.id && p.status === 'submitted');
  const pendingAmount = pendingUpi.reduce((s, p) => s + p.amount, 0);
  const nextDue = dueDateFor(monthKey(addMonths(now, now.slice(8) >= String(pg.dueDay).padStart(2, '0') ? 1 : 0)), pg);
  const notice = db.notices.filter((n) => n.pgId === pg.id).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at))[0];
  const request = db.complaints.filter((c) => c.tenantId === info.tenantId && c.status !== 'resolved').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const lastReceipt = db.payments.filter((p) => p.stayId === stay.id && p.status === 'confirmed').sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <Screen title={`${greeting()}, ${firstName(info.user.name)}`} subtitle={`${pg.name} · Room ${room.number}, bed ${bed.label}`} actions={<NotificationBell />} maxWidth={760}>
      {/* Rent card */}
      <Card style={{ backgroundColor: balance > 0 ? (late ? '#7F1D1D' : colors.ink) : colors.brand, borderColor: 'transparent', gap: space.lg, padding: space.xl }}>
        {balance > 0 ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text variant="smallStrong" color={late ? '#FECACA' : '#CBD5E1'}>
                {late ? 'RENT OVERDUE' : 'RENT DUE'}
              </Text>
              {late && oldest && (
                <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                  <Text variant="caption" color={colors.inverse}>
                    {daysBetween(oldest.dueDate, now)} DAYS LATE
                  </Text>
                </View>
              )}
            </View>
            <View>
              <Amount value={balance - pendingAmount > 0 ? balance - pendingAmount : balance} size="xl" color={colors.inverse} />
              <Text variant="body" color={late ? '#FECACA' : '#CBD5E1'}>
                {oldest ? `${oldest.label} · due ${formatDate(oldest.dueDate)}` : ''}
              </Text>
            </View>
            {pendingAmount > 0 && (
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', padding: space.md, borderRadius: radius.md }}>
                <Icon name="time-outline" size={18} color={colors.inverse} />
                <Text variant="small" color={colors.inverse} style={{ flex: 1 }}>
                  {formatINR(pendingAmount)} you paid by UPI is waiting for the PG to confirm.
                </Text>
              </View>
            )}
            {balance - pendingAmount > 0 && (
              <Button label="Pay rent" icon="qr-code-outline" size="lg" variant="secondary" onPress={() => router.push('/pay')} style={{ backgroundColor: colors.surface, borderColor: colors.surface }} />
            )}
          </>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="checkmark" size={30} color={colors.inverse} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="h2" color={colors.inverse}>
                You’re all paid up
              </Text>
              <Text variant="body" color="#CCFBF1">
                Next rent of {formatINR(stay.rent)} is due on {formatDate(nextDue)}.
              </Text>
            </View>
          </View>
        )}
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Shortcut icon="receipt-outline" label="Receipts" onPress={() => router.push('/payments')} />
        <Shortcut icon="construct-outline" label="Raise request" onPress={() => router.push('/complaints/new')} />
        <Shortcut icon="document-text-outline" label="House rules" onPress={() => router.push('/stay?section=rules')} />
        <Shortcut icon="bed-outline" label="My stay" onPress={() => router.push('/stay')} />
      </View>

      {request && (
        <Section title="Your request">
          <Card onPress={() => router.push(`/complaints/${request.id}`)} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text variant="bodyStrong" color={colors.ink} style={{ flex: 1 }}>
                {request.title}
              </Text>
              <Badge label={complaintStatusMeta[request.status].label} tone={complaintStatusMeta[request.status].tone} />
            </View>
            <Text variant="small" color={colors.muted}>
              Latest: {request.updates[request.updates.length - 1].text}
            </Text>
          </Card>
        </Section>
      )}

      {notice && (
        <Section title="Latest notice" action="All notices" onAction={() => router.push('/notices')}>
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name={notice.pinned ? 'pin' : 'megaphone-outline'} size={18} color={colors.brand} />
              <Text variant="bodyStrong" color={colors.ink} style={{ flex: 1 }}>
                {notice.title}
              </Text>
            </View>
            <Text variant="body" color={colors.text} numberOfLines={3}>
              {notice.body}
            </Text>
            <Text variant="small" color={colors.muted}>
              {notice.postedBy} · {formatDate(notice.at)}
            </Text>
          </Card>
        </Section>
      )}

      <Section title="My stay">
        <Card onPress={() => router.push('/stay')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="bed" size={22} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" color={colors.ink}>
              Room {room.number}, bed {bed.label}
            </Text>
            <Text variant="small" color={colors.muted}>
              Since {formatDate(stay.from)} · {formatINR(stay.rent)} a month
            </Text>
          </View>
          <Badge label={stayStatusMeta[stay.status].label} tone={stayStatusMeta[stay.status].tone} />
        </Card>
        {lastReceipt && (
          <Pressable onPress={() => router.push(`/receipt/${lastReceipt.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
            <Icon name="checkmark-circle" size={16} color={colors.success} />
            <Text variant="small" color={colors.muted}>
              Last payment {formatINR(lastReceipt.amount)} on {formatDate(lastReceipt.date)} · receipt {lastReceipt.receiptNo}
            </Text>
          </Pressable>
        )}
      </Section>
    </Screen>
  );
}

function Shortcut({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexBasis: '22%',
        flexGrow: 1,
        minWidth: 76,
        alignItems: 'center',
        gap: 6,
        paddingVertical: space.md,
        borderRadius: radius.lg,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      })}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={colors.brand} />
      </View>
      <Text variant="smallStrong" color={colors.text} align="center">
        {label}
      </Text>
    </Pressable>
  );
}
