import { router } from 'expo-router';

import { Amount, DueRow, PaymentRow } from '@/components/domain';
import { NotificationBell } from '@/components/shell';
import { Button, Card, EmptyState, List, Screen, Section, Text } from '@/components/ui';
import { dueBalance } from '@/data/logic';
import { duesForStay, tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, space } from '@/theme';
import { View } from 'react-native';

export default function TenantPayments() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const stay = info.tenantId ? tenantStay(db, info.tenantId) : undefined;
  if (!stay) {
    return (
      <Screen title="Payments">
        <Card>
          <EmptyState icon="wallet-outline" title="No payments yet" />
        </Card>
      </Screen>
    );
  }
  const dues = duesForStay(db, stay.id);
  const open = dues.filter((d) => dueBalance(d) > 0);
  const balance = open.reduce((s, d) => s + dueBalance(d), 0);
  const payments = db.payments.filter((p) => p.tenantId === info.tenantId).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Screen title="Payments" subtitle="Your dues and receipts" actions={<NotificationBell />} maxWidth={760}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <View style={{ flex: 1 }}>
          <Text variant="small" color={colors.muted}>
            Total due now
          </Text>
          <Amount value={balance} size="lg" color={balance ? colors.danger : colors.success} />
        </View>
        {balance > 0 && <Button label="Pay rent" icon="qr-code-outline" onPress={() => router.push('/pay')} />}
      </Card>

      {open.length > 0 && (
        <Section title="To pay">
          <List>
            {open.map((d, i) => (
              <DueRow key={d.id} due={d} last={i === open.length - 1} />
            ))}
          </List>
        </Section>
      )}

      <Section title="Payments and receipts">
        {payments.length ? (
          <List>
            {payments.map((p, i) => (
              <PaymentRow key={p.id} payment={p} last={i === payments.length - 1} onPress={() => router.push(`/receipt/${p.id}`)} />
            ))}
          </List>
        ) : (
          <Card>
            <EmptyState icon="receipt-outline" title="No payments yet" />
          </Card>
        )}
      </Section>

      <Section title="Past months">
        <List>
          {dues
            .filter((d) => dueBalance(d) === 0)
            .slice(0, 6)
            .map((d, i, arr) => (
              <DueRow key={d.id} due={d} last={i === arr.length - 1} />
            ))}
        </List>
      </Section>
    </Screen>
  );
}
