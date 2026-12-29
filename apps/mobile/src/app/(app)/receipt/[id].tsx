import { formatDate, formatINR } from '@staywise/shared';
import { useLocalSearchParams } from 'expo-router';
import { Platform, Share, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/brand';
import { Amount } from '@/components/domain';
import { Badge, Banner, Button, Card, Divider, EmptyState, KeyValue, Screen, Text, useFeedback } from '@/components/ui';
import { useSessionInfo, useStore } from '@/data/store';
import { paymentStatusMeta } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = useSessionInfo()!;
  const { db } = useStore();
  const { toast } = useFeedback();
  // Tenants see only their own receipts; staff see those of the PGs they work for.
  const p = db.payments.find((x) => x.id === id && (info.role === 'tenant' ? x.tenantId === info.tenantId : info.staffPgIds.includes(x.pgId)));

  if (!p) {
    return (
      <Screen title="Receipt" back>
        <Card>
          <EmptyState icon="receipt-outline" title="Receipt not found" />
        </Card>
      </Screen>
    );
  }

  const tenant = db.tenants.find((t) => t.id === p.tenantId)!;
  const pg = db.pgs.find((x) => x.id === p.pgId)!;
  const stay = db.stays.find((s) => s.id === p.stayId)!;
  const bed = db.beds.find((b) => b.id === stay.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const by = db.users.find((u) => u.id === p.by)?.name;
  const meta = paymentStatusMeta[p.status];
  const confirmed = p.status === 'confirmed';

  const credit = confirmed ? p.amount - p.allocations.reduce((s, a) => s + a.amount, 0) : 0;

  const share = async () => {
    const text = `${pg.name}\nReceipt ${p.receiptNo}\n${tenant.name}, Room ${room.number}\n${formatINR(p.amount)} by ${p.mode === 'cash' ? 'cash' : 'UPI'} on ${formatDate(p.date)}`;
    if (Platform.OS === 'web') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const clipboard = (globalThis as any).navigator?.clipboard;
      try {
        if (!clipboard) throw new Error('No clipboard');
        await clipboard.writeText(text);
        toast('Receipt copied');
      } catch {
        toast('Could not copy the receipt', 'danger');
      }
      return;
    }
    Share.share({ message: text });
  };

  return (
    <Screen
      title={confirmed ? `Receipt ${p.receiptNo}` : 'Payment'}
      back
      maxWidth={560}
      footer={confirmed ? <Button label={Platform.OS === 'web' ? 'Copy receipt' : 'Share receipt'} icon="share-outline" variant="secondary" size="lg" style={{ flex: 1 }} onPress={share} /> : undefined}>
      {!confirmed && (
        <Banner
          tone={meta.tone}
          icon={p.status === 'rejected' ? 'close-circle-outline' : 'time-outline'}
          title={p.status === 'rejected' ? 'This payment was rejected' : 'Waiting for confirmation'}
          message={p.status === 'rejected' ? `Reason: ${p.rejectReason}` : 'The PG will check their bank and confirm. A receipt is created after that.'}
        />
      )}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={styles.head}>
          <Logo size={40} inverse />
          <View style={{ flex: 1 }}>
            <Text variant="h3" color={colors.inverse}>
              {pg.name}
            </Text>
            <Text variant="small" color="#CCFBF1">
              {pg.address}
            </Text>
          </View>
        </View>
        <View style={{ padding: space.xl, gap: space.lg }}>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Text variant="caption" color={colors.muted}>
              AMOUNT {confirmed ? 'RECEIVED' : 'REPORTED'}
            </Text>
            <Amount value={p.amount} size="xl" />
            <View style={{ alignItems: 'center' }}>
              <Badge label={meta.label} tone={meta.tone} />
            </View>
          </View>
          <Divider />
          <View style={{ gap: 2 }}>
            {confirmed && <KeyValue label="Receipt number" value={p.receiptNo!} />}
            <KeyValue label="Date" value={formatDate(p.date)} />
            <KeyValue label="Received from" value={tenant.name} />
            <KeyValue label="Room" value={`${room.number}, bed ${bed.label}`} />
            <KeyValue label="Paid by" value={p.mode === 'cash' ? 'Cash' : 'UPI'} />
            {p.reference && <KeyValue label="UPI reference" value={p.reference} />}
            {by && <KeyValue label={p.mode === 'cash' ? 'Collected by' : 'Confirmed by'} value={by} />}
          </View>
          {(p.allocations.length > 0 || credit > 0) && (
            <>
              <Divider />
              <View style={{ gap: 2 }}>
                <Text variant="caption" color={colors.muted}>
                  APPLIED TO
                </Text>
                {p.allocations.map((a) => {
                  const d = db.dues.find((x) => x.id === a.dueId);
                  return <KeyValue key={a.dueId} label={d?.label ?? 'Due'} value={formatINR(a.amount)} />;
                })}
                {credit > 0 && <KeyValue label={stay.status === 'closed' ? 'Advance credit' : 'Advance credit for the next rent'} value={formatINR(credit)} />}
              </View>
            </>
          )}
        </View>
        <View style={styles.foot}>
          <Text variant="small" color={colors.muted} align="center">
            Paid directly to {pg.name}. Generated by StayWise.
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.xl, backgroundColor: colors.brand },
  foot: { padding: space.lg, backgroundColor: colors.surfaceAlt, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
});
