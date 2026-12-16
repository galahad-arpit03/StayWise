import { formatINR, rupees } from '@staywise/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Banner, Button, Card, Chips, Field, IconButton, Screen, Section, Segmented, Text, useFeedback } from '@/components/ui';
import { useStore } from '@/data/store';
import type { PG, RoomType } from '@/data/types';
import { roomTypeLabel } from '@/lib/labels';
import { colors, space } from '@/theme';

interface FloorRow {
  floor: string;
  from: string;
  to: string;
  type: RoomType;
  ac: boolean;
  rent: string;
}

const BEDS: Record<RoomType, number> = { single: 1, double: 2, triple: 3 };

/** PG setup with bulk room creation: "Floor 1, rooms 101 to 110, 2 beds each" (section 8.1). */
export default function NewPG() {
  const { actions } = useStore();
  const { toast } = useFeedback();
  const [d, setD] = useState({ name: '', area: '', city: 'Bengaluru', address: '', phone: '', upiId: '', dueDay: '5', noticeDays: '30' });
  const [gender, setGender] = useState<PG['gender']>('any');
  const [rows, setRows] = useState<FloorRow[]>([{ floor: '1', from: '101', to: '106', type: 'double', ac: false, rent: '8000' }]);
  const set = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const setRow = (i: number, patch: Partial<FloorRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const parsed = rows.map((r) => ({
    floor: Number(r.floor),
    from: Number(r.from),
    to: Number(r.to),
    type: r.type,
    ac: r.ac,
    rent: rupees(Number(r.rent) || 0),
    deposit: rupees((Number(r.rent) || 0) * 2),
  }));
  const validRows = parsed.filter((r) => r.floor >= 0 && r.from > 0 && r.to >= r.from && r.to - r.from < 50 && r.rent > 0);
  const roomCount = validRows.reduce((s, r) => s + (r.to - r.from + 1), 0);
  const bedCount = validRows.reduce((s, r) => s + (r.to - r.from + 1) * BEDS[r.type], 0);
  const valid = d.name.trim().length >= 3 && d.area.trim() && /@/.test(d.upiId) && validRows.length === rows.length && roomCount > 0;

  const save = () => {
    const id = actions.addPG({
      name: d.name.trim(),
      area: d.area.trim(),
      city: d.city.trim(),
      address: d.address.trim() || `${d.area}, ${d.city}`,
      phone: d.phone,
      upiId: d.upiId.trim(),
      dueDay: Math.min(Math.max(Number(d.dueDay) || 5, 1), 28),
      noticeDays: Number(d.noticeDays) || 30,
      gender,
      floors: validRows,
    });
    toast(`${d.name} created with ${roomCount} rooms and ${bedCount} beds`);
    router.replace(`/pgs/${id}`);
  };

  return (
    <Screen
      title="Add a PG"
      back
      maxWidth={760}
      footer={<Button label={roomCount ? `Create PG · ${roomCount} rooms, ${bedCount} beds` : 'Create PG'} size="lg" icon="checkmark" style={{ flex: 1 }} disabled={!valid} onPress={save} />}>
      <Section title="Details">
        <Card style={{ gap: space.lg }}>
          <Field label="PG name" placeholder="e.g. Lakeview PG for Women" value={d.name} onChangeText={set('name')} />
          <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 200 }}>
              <Field label="Area" placeholder="e.g. Indiranagar" value={d.area} onChangeText={set('area')} />
            </View>
            <View style={{ flex: 1, minWidth: 200 }}>
              <Field label="City" value={d.city} onChangeText={set('city')} />
            </View>
          </View>
          <Field label="Full address" placeholder="Building, street, pincode" value={d.address} onChangeText={set('address')} />
          <View style={{ gap: 6 }}>
            <Text variant="smallStrong" color={colors.ink}>
              Who can stay?
            </Text>
            <Segmented<PG['gender']>
              value={gender}
              onChange={setGender}
              options={[
                { value: 'men', label: 'Men' },
                { value: 'women', label: 'Women' },
                { value: 'any', label: 'Co-living' },
              ]}
            />
          </View>
        </Card>
      </Section>

      <Section title="Rent collection">
        <Card style={{ gap: space.lg }}>
          <Field label="UPI ID for rent" autoCapitalize="none" placeholder="yourname@okhdfcbank" value={d.upiId} onChangeText={set('upiId')} hint="Tenants pay you directly at this UPI ID. StayWise never holds the money." />
          <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 160 }}>
              <Field label="Rent due on day" keyboardType="number-pad" value={d.dueDay} onChangeText={set('dueDay')} />
            </View>
            <View style={{ flex: 1, minWidth: 160 }}>
              <Field label="Notice period (days)" keyboardType="number-pad" value={d.noticeDays} onChangeText={set('noticeDays')} />
            </View>
            <View style={{ flex: 1, minWidth: 160 }}>
              <Field label="Contact number" keyboardType="phone-pad" value={d.phone} onChangeText={set('phone')} />
            </View>
          </View>
        </Card>
      </Section>

      <Section title="Rooms" action="Add another floor" onAction={() => setRows((r) => [...r, { floor: String(r.length + 1), from: `${r.length + 1}01`, to: `${r.length + 1}06`, type: 'double', ac: false, rent: '8000' }])}>
        {rows.map((r, i) => {
          const p = parsed[i];
          const ok = validRows.includes(p);
          return (
            <Card key={i} style={{ gap: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="h3" color={colors.ink} style={{ flex: 1 }}>
                  {ok ? `Floor ${p.floor}: rooms ${p.from} to ${p.to}, ${BEDS[p.type]} bed${BEDS[p.type] > 1 ? 's' : ''} each` : 'Check the room numbers'}
                </Text>
                {rows.length > 1 && <IconButton icon="trash-outline" label="Remove floor" color={colors.danger} size={34} onPress={() => setRows((x) => x.filter((_, j) => j !== i))} />}
              </View>
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                <View style={{ width: 90 }}>
                  <Field label="Floor" keyboardType="number-pad" value={r.floor} onChangeText={(v) => setRow(i, { floor: v })} />
                </View>
                <View style={{ flex: 1, minWidth: 100 }}>
                  <Field label="First room" keyboardType="number-pad" value={r.from} onChangeText={(v) => setRow(i, { from: v })} />
                </View>
                <View style={{ flex: 1, minWidth: 100 }}>
                  <Field label="Last room" keyboardType="number-pad" value={r.to} onChangeText={(v) => setRow(i, { to: v })} />
                </View>
                <View style={{ flex: 1, minWidth: 120 }}>
                  <Field label="Rent per bed" prefix="₹" keyboardType="number-pad" value={r.rent} onChangeText={(v) => setRow(i, { rent: v.replace(/\D/g, '') })} />
                </View>
              </View>
              <Chips<RoomType>
                value={r.type}
                onChange={(t) => setRow(i, { type: t })}
                options={(Object.keys(roomTypeLabel) as RoomType[]).map((t) => ({ value: t, label: roomTypeLabel[t] }))}
              />
              <Chips value={r.ac ? 'ac' : 'nonac'} onChange={(v) => setRow(i, { ac: v === 'ac' })} options={[{ value: 'nonac', label: 'Non-AC' }, { value: 'ac', label: 'AC' }]} />
              {ok && (
                <Text variant="small" color={colors.muted}>
                  Deposit defaults to two months’ rent ({formatINR(p.deposit)}). You can change rent for each tenant later.
                </Text>
              )}
            </Card>
          );
        })}
      </Section>
      {roomCount > 0 && <Banner tone="success" icon="grid-outline" title={`${roomCount} rooms and ${bedCount} beds will be created`} message="All beds start as Vacant." />}
    </Screen>
  );
}
