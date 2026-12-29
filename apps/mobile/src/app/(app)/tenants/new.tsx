import { addDays, formatDate, formatINR, isValidISODate, rupees, toRupees } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import {
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Icon,
  KeyValue,
  Screen,
  Text,
  useFeedback,
} from '@/components/ui';
import { today } from '@/data/logic';
import { bedViews } from '@/data/selectors';
import { firstMonthPreview, useSessionInfo, useStore } from '@/data/store';
import { roomTypeLabel } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

const STEPS = ['Bed', 'Details', 'Rent', 'Review'] as const;

export default function NewTenant() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const params = useLocalSearchParams<{ bed?: string }>();

  const vacant = useMemo(() => bedViews(db, info.pgIds).filter((v) => v.status === 'vacant'), [db, info.pgIds]);
  // Opened from the bed map: the bed is chosen already, so start on step 2 with that room's rent.
  const [preset] = useState(() => vacant.find((v) => v.bed.id === params.bed));
  const [step, setStep] = useState(preset ? 1 : 0);
  const [bedId, setBedId] = useState<string | undefined>(params.bed);
  const [form, setForm] = useState({ name: '', phone: '', email: '', occupation: '', emergencyName: '', emergencyPhone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const bedView = vacant.find((v) => v.bed.id === bedId);
  const [rent, setRent] = useState(preset ? String(toRupees(preset.room.rent)) : '');
  const [deposit, setDeposit] = useState(preset ? String(toRupees(preset.room.deposit)) : '');
  const [from, setFrom] = useState(today());
  // Keeps the bed details, because after the move-in the bed is no longer in the vacant list.
  const [done, setDone] = useState<{ tenantId: string; name: string; phone: string; bed: NonNullable<typeof bedView> } | null>(null);

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const rentPaise = rupees(Number(rent.replace(/,/g, '')) || 0);
  const depositPaise = rupees(Number(deposit.replace(/,/g, '')) || 0);
  const preview = bedView && rentPaise > 0 && isValidISODate(from) ? firstMonthPreview(rentPaise, from, bedView.pg) : null;

  const next = () => {
    if (step === 0) {
      if (!bedView) return;
      setRent(String(toRupees(bedView.room.rent)));
      setDeposit(String(toRupees(bedView.room.deposit)));
    }
    if (step === 1) {
      const e: Record<string, string> = {};
      if (form.name.trim().length < 2) e.name = 'Enter the tenant’s full name.';
      if (form.phone.replace(/\D/g, '').length !== 10) e.phone = 'Enter a 10-digit mobile number.';
      if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email, or leave it empty.';
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    if (step === 2) {
      if (rentPaise <= 0 || !isValidISODate(from)) return;
    }
    setStep((s) => s + 1);
  };

  const submit = () => {
    if (!bedView) return;
    try {
      const tenantId = actions.moveIn({
        ...form,
        phone: `+91 ${form.phone.replace(/\D/g, '').replace(/(\d{5})(\d{5})/, '$1 $2')}`,
        bedId: bedView.bed.id,
        rent: rentPaise,
        deposit: depositPaise,
        from,
      });
      toast(`${form.name} added to Room ${bedView.room.number}`);
      setDone({ tenantId, name: form.name, phone: form.phone.replace(/\D/g, ''), bed: bedView });
    } catch (e) {
      toast((e as Error).message, 'danger');
    }
  };

  if (done) {
    const bedView = done.bed;
    const message = `Hi ${done.name.split(' ')[0]}, welcome to ${bedView.pg.name}! Join StayWise to see your rent, pay by UPI and raise requests: https://staywise.app/join/${done.tenantId}`;
    return (
      <Screen title="Tenant added" maxWidth={640}>
        <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxxl }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="checkmark" size={38} color={colors.success} />
          </View>
          <Text variant="h2" color={colors.ink} align="center">
            {done.name} is {from > today() ? 'booked' : 'checked in'}
          </Text>
          <Text variant="body" color={colors.muted} align="center" style={{ maxWidth: 420 }}>
            {from > today()
              ? `Bed ${bedView.room.number}-${bedView.bed.label} is reserved until ${formatDate(from)}.`
              : `Bed ${bedView.room.number}-${bedView.bed.label} is now occupied. Rent starts today.`}{' '}
            Send the invitation so they can join the app. It works for 7 days.
          </Text>
        </Card>
        <Button label="Send invitation on WhatsApp" icon="logo-whatsapp" size="lg" onPress={() => Linking.openURL(`https://wa.me/91${done.phone}?text=${encodeURIComponent(message)}`)} />
        <Button label="Open tenant profile" variant="secondary" size="lg" onPress={() => router.replace(`/tenants/${done.tenantId}`)} />
        <Button label="Add another tenant" variant="ghost" onPress={() => router.replace('/tenants/new')} />
      </Screen>
    );
  }

  return (
    <Screen
      title="Add tenant"
      back
      maxWidth={720}
      footer={
        <>
          {step > 0 && <Button label="Back" variant="secondary" size="lg" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} />}
          {step < 3 ? (
            <Button label="Continue" size="lg" iconRight="arrow-forward" onPress={next} disabled={step === 0 && !bedView} style={{ flex: 2 }} />
          ) : (
            <Button label={from > today() ? 'Reserve bed' : 'Add and check in'} size="lg" icon="checkmark" onPress={submit} style={{ flex: 2 }} />
          )}
        </>
      }>
      <Stepper step={step} />

      {step === 0 &&
        (vacant.length === 0 ? (
          <Card>
            <EmptyState icon="bed-outline" title="No vacant beds" message="Every bed is occupied, reserved or blocked. Make a blocked bed available from the bed map." />
          </Card>
        ) : (
          <View style={{ gap: space.md }}>
            <Text variant="h3" color={colors.ink}>
              Choose a vacant bed
            </Text>
            {info.pgs.map((pg) => {
              const beds = vacant.filter((v) => v.pg.id === pg.id);
              if (!beds.length) return null;
              return (
                <View key={pg.id} style={{ gap: space.sm }}>
                  {info.pgs.length > 1 && (
                    <Text variant="caption" color={colors.muted}>
                      {pg.name.toUpperCase()}
                    </Text>
                  )}
                  {beds.map((v) => {
                    const active = v.bed.id === bedId;
                    return (
                      <Pressable
                        key={v.bed.id}
                        onPress={() => setBedId(v.bed.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: space.md,
                          padding: space.lg,
                          borderRadius: radius.md,
                          borderWidth: 1.5,
                          borderColor: active ? colors.brand : colors.border,
                          backgroundColor: active ? colors.brandSoft : colors.surface,
                        }}>
                        <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
                          <Text variant="bodyStrong" color={colors.success}>
                            {v.bed.label}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text variant="bodyStrong" color={colors.ink}>
                            Room {v.room.number} · Bed {v.bed.label}
                          </Text>
                          <Text variant="small" color={colors.muted}>
                            {roomTypeLabel[v.room.type]}
                            {v.room.ac ? ' · AC' : ''} · Vacant {v.vacantDays} days
                          </Text>
                        </View>
                        <Text variant="bodyStrong" color={colors.ink} tabular>
                          {formatINR(v.room.rent)}
                        </Text>
                        <Icon name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? colors.brand : colors.borderStrong} />
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        ))}

      {step === 1 && (
        <Card style={{ gap: space.lg }}>
          <Field label="Full name" placeholder="As on their ID" value={form.name} onChangeText={set('name')} error={errors.name} autoFocus />
          <Field label="Mobile number" prefix="+91" keyboardType="number-pad" maxLength={11} placeholder="98765 43210" value={form.phone} onChangeText={set('phone')} error={errors.phone} hint="The invitation is sent to this number." />
          <Field label="Email (optional)" keyboardType="email-address" autoCapitalize="none" placeholder="name@example.com" value={form.email} onChangeText={set('email')} error={errors.email} />
          <Field label="Work or college (optional)" placeholder="e.g. Software engineer, Infosys" value={form.occupation} onChangeText={set('occupation')} />
          <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 220 }}>
              <Field label="Emergency contact (optional)" placeholder="Name and relation" value={form.emergencyName} onChangeText={set('emergencyName')} />
            </View>
            <View style={{ flex: 1, minWidth: 220 }}>
              <Field label="Emergency phone" keyboardType="phone-pad" placeholder="98765 43210" value={form.emergencyPhone} onChangeText={set('emergencyPhone')} />
            </View>
          </View>
        </Card>
      )}

      {step === 2 && bedView && (
        <>
          <Card style={{ gap: space.lg }}>
            <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 200 }}>
                <Field label="Monthly rent" prefix="₹" keyboardType="number-pad" value={rent} onChangeText={(t) => setRent(t.replace(/[^\d]/g, ''))} hint={`Room default: ${formatINR(bedView.room.rent)}`} />
              </View>
              <View style={{ flex: 1, minWidth: 200 }}>
                <Field label="Security deposit" prefix="₹" keyboardType="number-pad" value={deposit} onChangeText={(t) => setDeposit(t.replace(/[^\d]/g, ''))} hint={`Room default: ${formatINR(bedView.room.deposit)}`} />
              </View>
            </View>
            <View style={{ gap: space.sm }}>
              <Text variant="smallStrong" color={colors.ink}>
                Move-in date
              </Text>
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                {[0, 1, 3, 7].map((d) => {
                  const v = addDays(today(), d);
                  return <Button key={d} size="sm" label={d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : formatDate(v, { year: false })} variant={from === v ? 'primary' : 'secondary'} onPress={() => setFrom(v)} />;
                })}
              </View>
              <Field placeholder="YYYY-MM-DD" value={from} onChangeText={setFrom} error={isValidISODate(from) ? undefined : 'Enter a real date, like 2027-01-15.'} hint="A future date reserves the bed until they arrive." />
            </View>
          </Card>
          {preview && (
            <Banner
              tone="info"
              icon="calculator-outline"
              title={`First month: ${formatINR(preview.amount)}`}
              message={preview.amount === rentPaise ? 'Full month’s rent.' : `${preview.label.replace(/^Rent, /, '')}. Part months are charged by the day: rent × days stayed ÷ days in the month.`}
            />
          )}
        </>
      )}

      {step === 3 && bedView && (
        <Card style={{ gap: 2 }}>
          <KeyValue label="Tenant" value={form.name} />
          <KeyValue label="Mobile" value={`+91 ${form.phone}`} />
          {!!form.email && <KeyValue label="Email" value={form.email} />}
          <KeyValue label="PG" value={bedView.pg.name} />
          <KeyValue label="Bed" value={`Room ${bedView.room.number}, bed ${bedView.bed.label}`} />
          <KeyValue label="Move-in" value={formatDate(from)} />
          <KeyValue label="Monthly rent" value={formatINR(rentPaise)} />
          <KeyValue label="Deposit" value={formatINR(depositPaise)} />
          {preview && <KeyValue label="First month’s rent" value={formatINR(preview.amount)} strong />}
        </Card>
      )}
    </Screen>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      {STEPS.map((s, i) => {
        const doneStep = i < step;
        const active = i === step;
        return (
          <View key={s} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: doneStep || active ? colors.brand : colors.border }} />
            <Text variant="caption" color={active ? colors.brand : doneStep ? colors.ink : colors.subtle}>
              {i + 1}. {s.toUpperCase()}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
