import { formatINRCompact } from '@staywise/shared';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge, Button, Card, Icon, Progress, Screen, Text } from '@/components/ui';
import { bedViews, moneySummary, occupancy } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, radius, space } from '@/theme';

export default function MyPGs() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const owner = info.user.assignments.find((a) => a.role === 'owner');
  const pgs = db.pgs.filter((p) => owner?.pgIds.includes(p.id));

  return (
    <Screen title="My PGs" subtitle="Each PG has its own rooms, rent, rules and UPI ID." back actions={<Button label="Add PG" icon="add" size="sm" onPress={() => router.push('/pgs/new')} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {pgs.map((pg) => {
          const views = bedViews(db, [pg.id]);
          const o = occupancy(views);
          const m = moneySummary(db, [pg.id]);
          const rooms = db.rooms.filter((r) => r.pgId === pg.id).length;
          return (
            <Card key={pg.id} onPress={() => router.push(`/pgs/${pg.id}`)} style={{ flex: 1, minWidth: 300, gap: space.lg }}>
              <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
                <View style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="business" size={24} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="h3" color={colors.ink}>
                    {pg.name}
                  </Text>
                  <Text variant="small" color={colors.muted}>
                    {pg.area}, {pg.city}
                  </Text>
                </View>
                <Badge label={pg.gender === 'men' ? 'Men' : pg.gender === 'women' ? 'Women' : 'Co-living'} tone="neutral" dot={false} />
              </View>
              <View style={{ flexDirection: 'row', gap: space.xl }}>
                <Stat label="Rooms" value={String(rooms)} />
                <Stat label="Beds" value={String(o.total)} />
                <Stat label="Vacant" value={String(o.vacant)} />
                <Stat label="This month" value={formatINRCompact(m.collected)} />
              </View>
              <View style={{ gap: 6 }}>
                <Text variant="small" color={colors.muted}>
                  {Math.round(o.rate * 100)}% occupied
                </Text>
                <Progress value={o.rate} tone="info" />
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="small" color={colors.muted}>
        {label}
      </Text>
      <Text variant="h3" color={colors.ink} tabular>
        {value}
      </Text>
    </View>
  );
}
