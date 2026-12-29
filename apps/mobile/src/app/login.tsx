import { Redirect, router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo, Wordmark } from '@/components/brand';
import { Avatar, Button, Field, Icon, Segmented, Text, useIsWide, type IconName } from '@/components/ui';
import { DEMO } from '@/data/seed';
import { useStore } from '@/data/store';
import { colors, font, radius, space } from '@/theme';

type Method = 'phone' | 'email';

const DEMO_ACCOUNTS: { id: string; name: string; role: string; detail: string }[] = [
  { id: DEMO.owner, name: 'Ravi Sharma', role: 'Owner', detail: 'Owns 2 PGs, also manages one' },
  { id: DEMO.manager, name: 'Neha Verma', role: 'Manager', detail: 'Runs both PGs day to day' },
  { id: DEMO.tenant, name: 'Priya Nair', role: 'Tenant', detail: 'Lives in Sunrise Residency' },
];

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'grid-outline', title: 'Live bed map', text: 'See every vacant, reserved and occupied bed at a glance.' },
  { icon: 'wallet-outline', title: 'Rent without the register', text: 'Dues, UPI confirmations and receipts in one place.' },
  { icon: 'people-outline', title: 'Tenants in the loop', text: 'Tenants pay, raise complaints and read notices in the app.' },
];

export default function Login() {
  const { session, db, login } = useStore();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const [method, setMethod] = useState<Method>('phone');
  const [contact, setContact] = useState('');
  const [step, setStep] = useState<'contact' | 'code'>('contact');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (session) return <Redirect href="/" />;

  const digits = contact.replace(/\D/g, '');
  const contactValid = method === 'phone' ? digits.length === 10 : /\S+@\S+\.\S+/.test(contact);

  const sendCode = () => {
    if (!contactValid) {
      setError(method === 'phone' ? 'Enter a 10-digit mobile number.' : 'Enter a valid email address.');
      return;
    }
    setError(undefined);
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStep('code');
    }, 500);
  };

  // The code is passed in, because state has not caught up yet when the last digit is typed.
  const verify = (value: string) => {
    if (value.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    // Sample data only: a known number or email signs in as that person; anything else opens the owner account.
    const match = db.users.find((u) =>
      method === 'phone' ? u.phone.replace(/\D/g, '').endsWith(digits) : u.email.toLowerCase() === contact.trim().toLowerCase(),
    );
    login(match?.id ?? DEMO.owner);
    router.replace('/');
  };

  const form = (
    <View style={{ gap: space.xl, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
      {!wide && (
        <View style={{ alignItems: 'flex-start', marginBottom: space.sm }}>
          <Wordmark size={22} />
        </View>
      )}
      {step === 'contact' ? (
        <>
          <View style={{ gap: 6 }}>
            <Text variant="display" color={colors.ink}>
              Welcome
            </Text>
            <Text variant="body" color={colors.muted}>
              Sign in to manage your PG or see your stay.
            </Text>
          </View>
          <Segmented<Method>
            value={method}
            onChange={(m) => {
              setMethod(m);
              setContact('');
              setError(undefined);
            }}
            options={[
              { value: 'phone', label: 'Mobile number' },
              { value: 'email', label: 'Email' },
            ]}
          />
          {method === 'phone' ? (
            <Field
              label="Mobile number"
              prefix="+91"
              keyboardType="number-pad"
              placeholder="98765 43210"
              maxLength={11}
              value={contact}
              onChangeText={(t) => setContact(t.replace(/[^\d ]/g, ''))}
              error={error}
              onSubmitEditing={sendCode}
              autoFocus={wide}
            />
          ) : (
            <Field
              label="Email"
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@example.com"
              value={contact}
              onChangeText={setContact}
              error={error}
              onSubmitEditing={sendCode}
              autoFocus={wide}
            />
          )}
          <Button label="Send code" size="lg" onPress={sendCode} loading={busy} iconRight="arrow-forward" />
          <Text variant="small" color={colors.muted} align="center">
            New owner? Sign up is coming soon. Tenants and managers join by invitation.
          </Text>
        </>
      ) : (
        <>
          <Pressable onPress={() => { setStep('contact'); setCode(''); setError(undefined); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityRole="button">
            <Icon name="chevron-back" size={18} color={colors.brand} />
            <Text variant="bodyStrong" color={colors.brand}>
              Change {method === 'phone' ? 'number' : 'email'}
            </Text>
          </Pressable>
          <View style={{ gap: 6 }}>
            <Text variant="display" color={colors.ink}>
              Enter the code
            </Text>
            <Text variant="body" color={colors.muted}>
              We sent a 6-digit code to{' '}
              <Text variant="bodyStrong" color={colors.ink}>
                {method === 'phone' ? `+91 ${contact}` : contact}
              </Text>
            </Text>
          </View>
          <CodeInput value={code} onChange={(c) => { setCode(c); setError(undefined); }} onDone={verify} />
          {error && (
            <Text variant="small" color={colors.danger}>
              {error}
            </Text>
          )}
          <Button label="Verify and sign in" size="lg" onPress={() => verify(code)} disabled={code.length !== 6} />
          <View style={styles.hint}>
            <Icon name="information-circle-outline" size={18} color={colors.info} />
            <Text variant="small" color={colors.text} style={{ flex: 1 }}>
              Sample version: any 6 digits will work.
            </Text>
          </View>
        </>
      )}

      <View style={{ gap: space.md, marginTop: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={styles.rule} />
          <Text variant="caption" color={colors.subtle}>
            OR EXPLORE WITH A SAMPLE ACCOUNT
          </Text>
          <View style={styles.rule} />
        </View>
        {DEMO_ACCOUNTS.map((a) => (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            onPress={() => {
              login(a.id);
              router.replace('/');
            }}
            style={({ pressed }) => [styles.demo, pressed && { backgroundColor: colors.surfaceAlt }]}>
            <Avatar name={a.name} size={40} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color={colors.ink}>
                {a.name} · {a.role}
              </Text>
              <Text variant="small" color={colors.muted}>
                {a.detail}
              </Text>
            </View>
            <Icon name="arrow-forward" size={18} color={colors.brand} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        {wide && (
          <View style={styles.brandPanel}>
            <Wordmark size={24} inverse />
            <View style={{ gap: space.xxl, maxWidth: 440 }}>
              <Text style={{ fontFamily: font.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: -1 }} color={colors.inverse}>
                Run your PG without the paper register.
              </Text>
              <View style={{ gap: space.lg }}>
                {FEATURES.map((f) => (
                  <View key={f.title} style={{ flexDirection: 'row', gap: space.md }}>
                    <View style={styles.featureIcon}>
                      <Icon name={f.icon} size={20} color={colors.inverse} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" color={colors.inverse}>
                        {f.title}
                      </Text>
                      <Text variant="small" color="#CCFBF1">
                        {f.text}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
            <Text variant="small" color="#99F6E4">
              Made for PG owners, managers and tenants in India.
            </Text>
            <View style={styles.watermark} pointerEvents="none">
              <Logo size={360} inverse />
            </View>
          </View>
        )}
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: space.xl,
            paddingTop: insets.top + space.xxl,
            paddingBottom: insets.bottom + space.xxl,
          }}>
          {form}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

function CodeInput({ value, onChange, onDone }: { value: string; onChange: (v: string) => void; onDone: (v: string) => void }) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', gap: space.sm }} accessibilityLabel="Verification code">
      {Array.from({ length: 6 }).map((_, i) => {
        const active = i === value.length;
        return (
          <View key={i} style={[styles.codeBox, active && { borderColor: colors.brand, backgroundColor: colors.brandSoft }, !!value[i] && { borderColor: colors.ink }]}>
            <Text style={{ fontFamily: font.bold, fontSize: 22, lineHeight: 28 }} color={colors.ink}>
              {value[i] ?? ''}
            </Text>
          </View>
        );
      })}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => {
          const v = t.replace(/\D/g, '').slice(0, 6);
          onChange(v);
          if (v.length === 6) setTimeout(() => onDone(v), 50);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
        autoFocus
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  brandPanel: {
    width: '44%',
    maxWidth: 620,
    backgroundColor: colors.brand,
    padding: 56,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  watermark: { position: 'absolute', right: -90, bottom: -90, opacity: 0.08 },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hint: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.infoSoft },
  codeBox: {
    flex: 1,
    height: 56,
    maxWidth: 60,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
