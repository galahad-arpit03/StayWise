import { formatINR } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Button, Card, EmptyState, KeyValue, List, ListItem, Screen, Section, Text } from '@/components/ui';
import { useSessionInfo, useStore } from '@/data/store';
import { roomTypeLabel } from '@/lib/labels';
import { colors, space } from '@/theme';

export default function PGDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = useSessionInfo()!;
  const { db } = useStore();
  const pg = db.pgs.find((p) => p.id === id);

  if (!pg || !info.user.assignments.some((a) => a.role !== 'tenant' && a.pgIds.includes(pg.id))) {
    return (
      <Screen title="PG" back>
        <Card>
          <EmptyState icon="business-outline" title="PG not found" />
        </Card>
      </Screen>
    );
  }

  const rooms = db.rooms.filter((r) => r.pgId === pg.id);
  const types = [...new Map(rooms.map((r) => [`${r.type}-${r.ac}-${r.rent}`, r])).values()];
  const joinUrl = `https://staywise.app/join/${pg.code.toLowerCase()}-${pg.id}`;

  return (
    <Screen title={pg.name} subtitle={pg.address} back>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg, alignItems: 'flex-start' }}>
        <View style={{ flex: 1.4, minWidth: 300, gap: space.lg }}>
          <Section title="Rent and rules">
            <Card style={{ gap: 2 }}>
              <KeyValue label="Rent due on" value={`${pg.dueDay}th of each month`} />
              <KeyValue label="Notice period" value={`${pg.noticeDays} days`} />
              <KeyValue
                label="Late fee"
                value={pg.lateFee.kind === 'none' ? 'Off' : pg.lateFee.kind === 'fixed' ? formatINR(pg.lateFee.amount) : `${formatINR(pg.lateFee.amount)} a day, up to ${formatINR(pg.lateFee.max)}`}
              />
              <KeyValue label="UPI ID for rent" value={pg.upiId} />
              <KeyValue label="Contact" value={pg.phone} />
            </Card>
          </Section>
          <Section title="Room types">
            <List>
              {types.map((r, i) => (
                <ListItem
                  key={r.id}
                  icon="bed-outline"
                  iconTone="brand"
                  title={`${roomTypeLabel[r.type]}${r.ac ? ', AC' : ''}`}
                  subtitle={`${rooms.filter((x) => x.type === r.type && x.ac === r.ac && x.rent === r.rent).length} rooms · deposit ${formatINR(r.deposit)}`}
                  right={
                    <Text variant="bodyStrong" color={colors.ink} tabular>
                      {formatINR(r.rent)}
                    </Text>
                  }
                  last={i === types.length - 1}
                />
              ))}
            </List>
          </Section>
          <Section title="House rules">
            <Card style={{ gap: space.sm }}>
              {pg.rules.map((r, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
                  <Text variant="bodyStrong" color={colors.brand}>
                    {i + 1}.
                  </Text>
                  <Text variant="body" color={colors.text} style={{ flex: 1 }}>
                    {r}
                  </Text>
                </View>
              ))}
            </Card>
          </Section>
        </View>
        <View style={{ flex: 1, minWidth: 280, gap: space.lg }}>
          <Section title="Joining page">
            <Card style={{ alignItems: 'center', gap: space.md }}>
              <View style={{ padding: space.md, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
                <QRCode value={joinUrl} size={168} color={colors.ink} />
              </View>
              <Text variant="body" color={colors.muted} align="center">
                Print this QR code at reception. People who scan it can send a joining request; you approve it and choose a bed.
              </Text>
            </Card>
          </Section>
          <Button label="View bed map" icon="grid-outline" variant="secondary" onPress={() => router.push(`/beds?pg=${pg.id}`)} />
        </View>
      </View>
    </Screen>
  );
}
