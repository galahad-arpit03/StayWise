import { formatINR, rupees, toRupees } from '@staywise/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Amount } from '@/components/domain';
import { Banner, Button, Card, EmptyState, Field, Icon, Screen, Text, useFeedback, useIsWide } from '@/components/ui';
import { dueBalance } from '@/data/logic';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, radius, space } from '@/theme';

/** Pay rent by UPI straight to the owner, then report the reference number (section 9.3). */
export default function PayRent() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const wide = useIsWide();
  const stay = info.tenantId ? tenantStay(db, info.tenantId) : undefined;
  const open = stay ? db.dues.filter((d) => d.stayId === stay.id && dueBalance(d) > 0) : [];
  const pending = stay ? db.payments.filter((p) => p.stayId === stay.id && p.status === 'submitted').reduce((s, p) => s + p.amount, 0) : 0;
  const balance = Math.max(open.reduce((s, d) => s + dueBalance(d), 0) - pending, 0);
  const [amount, setAmount] = useState(String(toRupees(balance)));
  const [reference, setReference] = useState('');
  const [done, setDone] = useState(false);

  if (!stay) {
    return (
      <Screen title="Pay rent" back>
        <Card>
          <EmptyState icon="wallet-outline" title="No stay found" />
        </Card>
      </Screen>
    );
  }

  const pg = db.pgs.find((p) => p.id === stay.pgId)!;
  const amountPaise = rupees(Number(amount) || 0);
  const upiUrl = `upi://pay?pa=${encodeURIComponent(pg.upiId)}&pn=${encodeURIComponent(pg.name)}&am=${toRupees(amountPaise).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Rent ${info.user.name}`)}`;
  const refUsed = reference.length === 12 && actions.isReferenceUsed(reference);
  const canSubmit = amountPaise > 0 && reference.length === 12 && !refUsed;

  if (done) {
    return (
      <Screen title="Payment sent" maxWidth={560}>
        <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxxl }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="time" size={36} color={colors.warning} />
          </View>
          <Text variant="h2" color={colors.ink} align="center">
            Waiting for {pg.name} to confirm
          </Text>
          <Text variant="body" color={colors.muted} align="center" style={{ maxWidth: 400 }}>
            We told the PG about your {formatINR(amountPaise)} payment. You will get a receipt as soon as they see it in their bank.
          </Text>
        </Card>
        <Button label="Back to home" size="lg" onPress={() => router.replace('/home')} />
      </Screen>
    );
  }

  return (
    <Screen
      title="Pay rent"
      subtitle={`Pay ${pg.name} directly by UPI.`}
      back
      maxWidth={640}
      footer={
        <Button
          label="I have paid"
          icon="checkmark"
          size="lg"
          style={{ flex: 1 }}
          disabled={!canSubmit}
          onPress={() => {
            actions.submitUpi({ stayId: stay.id, amount: amountPaise, reference });
            toast('Payment reported to the PG');
            setDone(true);
          }}
        />
      }>
      <Card style={{ gap: space.md }}>
        <Text variant="h3" color={colors.ink}>
          1. Amount
        </Text>
        <Field prefix="₹" keyboardType="number-pad" value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ''))} style={{ fontSize: 24 }} hint={`Total due: ${formatINR(balance)}. You can pay part of it.`} />
      </Card>

      <Card style={{ gap: space.lg }}>
        <Text variant="h3" color={colors.ink}>
          2. Pay by UPI
        </Text>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.xl, alignItems: 'center' }}>
          <View style={{ padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            <QRCode value={upiUrl} size={180} color={colors.ink} />
          </View>
          <View style={{ flex: 1, gap: space.md, alignSelf: 'stretch' }}>
            <View>
              <Text variant="small" color={colors.muted}>
                Pay to
              </Text>
              <Text variant="bodyStrong" color={colors.ink}>
                {pg.name}
              </Text>
              <Text variant="body" color={colors.brand} selectable>
                {pg.upiId}
              </Text>
            </View>
            <View>
              <Text variant="small" color={colors.muted}>
                Amount
              </Text>
              <Amount value={amountPaise} size="lg" />
            </View>
            {Platform.OS !== 'web' ? (
              <Button label="Open UPI app" icon="open-outline" onPress={() => Linking.openURL(upiUrl).catch(() => toast('No UPI app found on this phone', 'danger'))} />
            ) : (
              <Text variant="small" color={colors.muted}>
                Scan the QR code with any UPI app: Google Pay, PhonePe, Paytm or your bank’s app.
              </Text>
            )}
          </View>
        </View>
      </Card>

      <Card style={{ gap: space.md }}>
        <Text variant="h3" color={colors.ink}>
          3. Enter the UPI reference number
        </Text>
        <Field
          keyboardType="number-pad"
          placeholder="12-digit number, e.g. 412345678901"
          value={reference}
          onChangeText={(t) => setReference(t.replace(/\D/g, '').slice(0, 12))}
          error={refUsed ? 'This reference number has already been used.' : undefined}
          hint="Find it in your UPI app under the payment details. It may be called UTR or transaction ID."
        />
      </Card>
      <Banner tone="info" icon="shield-checkmark-outline" title="Your money goes straight to the PG" message="StayWise never holds your rent. Your payment counts once the PG confirms it." />
    </Screen>
  );
}
