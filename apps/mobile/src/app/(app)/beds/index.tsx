import { formatDate, formatINR } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { BedTile, Legend } from '@/components/domain';
import { ContextSwitcher, NotificationBell } from '@/components/shell';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Chips,
  EmptyState,
  Field,
  KeyValue,
  Screen,
  Sheet,
  Text,
  useFeedback,
} from '@/components/ui';
import { bedViews, occupancy, type BedView } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { BedStatus } from '@/data/types';
import { bedStatusMeta, roomTypeLabel, stayStatusMeta } from '@/lib/labels';
import { colors, space } from '@/theme';

type Filter = 'all' | BedStatus;

export default function Beds() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast, confirm } = useFeedback();
  const params = useLocalSearchParams<{ filter?: Filter; pg?: string }>();
  const [filter, setFilter] = useState<Filter>(params.filter ?? 'all');
  useEffect(() => {
    if (params.filter) setFilter(params.filter);
  }, [params.filter]);
  const [selected, setSelected] = useState<BedView | null>(null);
  const [blockReason, setBlockReason] = useState('');

  const pgIds = params.pg && info.pgIds.includes(params.pg) ? [params.pg] : info.pgIds;
  const views = useMemo(() => bedViews(db, pgIds), [db, pgIds]);
  const occ = occupancy(views);
  const visible = filter === 'all' ? views : views.filter((v) => v.status === filter);

  // PG → floor → room → beds
  const grouped = useMemo(() => {
    const out: { pgName: string; pgId: string; floors: { floor: number; rooms: { room: BedView['room']; beds: BedView[] }[] }[] }[] = [];
    for (const pg of db.pgs.filter((p) => pgIds.includes(p.id))) {
      const inPg = visible.filter((v) => v.pg.id === pg.id);
      if (!inPg.length) continue;
      const floors = [...new Set(inPg.map((v) => v.room.floor))].sort();
      out.push({
        pgName: pg.name,
        pgId: pg.id,
        floors: floors.map((floor) => {
          const rooms = [...new Map(inPg.filter((v) => v.room.floor === floor).map((v) => [v.room.id, v.room])).values()].sort((a, b) =>
            a.number.localeCompare(b.number),
          );
          return { floor, rooms: rooms.map((room) => ({ room, beds: inPg.filter((v) => v.room.id === room.id) })) };
        }),
      });
    }
    return out;
  }, [db.pgs, pgIds, visible]);

  const sel = selected ? views.find((v) => v.bed.id === selected.bed.id) ?? null : null;

  return (
    <Screen
      eyebrow={<ContextSwitcher />}
      title="Beds"
      subtitle={`${occ.occupied} of ${occ.total - occ.blocked} beds occupied · ${Math.round(occ.rate * 100)}%`}
      actions={
        <>
          <NotificationBell />
          <Button label="Add tenant" icon="person-add-outline" size="sm" onPress={() => router.push('/tenants/new')} />
        </>
      }>
      <Chips<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All', count: occ.total },
          { value: 'vacant', label: 'Vacant', count: occ.vacant },
          { value: 'reserved', label: 'Reserved', count: occ.reserved },
          { value: 'occupied', label: 'Occupied', count: occ.occupied - occ.notice },
          { value: 'notice', label: 'On notice', count: occ.notice },
          { value: 'blocked', label: 'Blocked', count: occ.blocked },
        ]}
      />
      <Legend />

      {grouped.length === 0 && (
        <Card>
          <EmptyState icon="bed-outline" title={`No ${filter === 'all' ? '' : bedStatusMeta[filter as BedStatus].label.toLowerCase()} beds`} message="Try another filter." />
        </Card>
      )}

      {grouped.map((g) => (
        <View key={g.pgId} style={{ gap: space.md }}>
          {pgIds.length > 1 && (
            <Text variant="h2" color={colors.ink}>
              {g.pgName}
            </Text>
          )}
          {g.floors.map((f) => (
            <Card key={f.floor} style={{ gap: space.md }}>
              <Text variant="caption" color={colors.muted}>
                FLOOR {f.floor}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
                {f.rooms.map(({ room, beds }) => (
                  <View key={room.id} style={{ gap: 6, flexGrow: beds.length, flexBasis: beds.length * 108, minWidth: Math.min(beds.length * 108, 300) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                      <Text variant="bodyStrong" color={colors.ink}>
                        {room.number}
                      </Text>
                      <Text variant="small" color={colors.muted}>
                        {roomTypeLabel[room.type]}
                        {room.ac ? ' · AC' : ''} · {formatINR(room.rent)}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      {beds.map((v) => (
                        <BedTile key={v.bed.id} view={v} onPress={() => setSelected(v)} />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </Card>
          ))}
        </View>
      ))}

      <Sheet
        visible={!!sel}
        onClose={() => {
          setSelected(null);
          setBlockReason('');
        }}
        title={sel ? `Room ${sel.room.number} · Bed ${sel.bed.label}` : ''}
        footer={
          sel && (
            <>
              {sel.status === 'vacant' && (
                <Button
                  label="Add tenant to this bed"
                  icon="person-add-outline"
                  style={{ flex: 1 }}
                  onPress={() => {
                    setSelected(null);
                    router.push(`/tenants/new?bed=${sel.bed.id}`);
                  }}
                />
              )}
              {sel.tenant && (
                <Button
                  label="Open tenant"
                  iconRight="arrow-forward"
                  style={{ flex: 1 }}
                  onPress={() => {
                    setSelected(null);
                    router.push(`/tenants/${sel.tenant!.id}`);
                  }}
                />
              )}
              {sel.status === 'blocked' && (
                <Button
                  label="Make available"
                  icon="lock-open-outline"
                  style={{ flex: 1 }}
                  onPress={() => {
                    actions.toggleBlock(sel.bed.id);
                    toast(`Bed ${sel.room.number}-${sel.bed.label} is available`);
                    setSelected(null);
                  }}
                />
              )}
            </>
          )
        }>
        {sel && (
          <>
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              <Badge label={bedStatusMeta[sel.status].label} tone={bedStatusMeta[sel.status].tone} />
              <Text variant="small" color={colors.muted}>
                {sel.pg.name}
              </Text>
            </View>
            <Card flat style={{ gap: 2 }}>
              <KeyValue label="Room type" value={`${roomTypeLabel[sel.room.type]}${sel.room.ac ? ', AC' : ''}`} />
              <KeyValue label="Rent" value={`${formatINR(sel.room.rent)} / month`} />
              <KeyValue label="Deposit" value={formatINR(sel.room.deposit)} />
              {sel.status === 'vacant' && <KeyValue label="Vacant for" value={`${sel.vacantDays} days`} />}
            </Card>
            {sel.tenant && sel.stay && (
              <Card flat style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Avatar name={sel.tenant.name} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong" color={colors.ink}>
                    {sel.tenant.name}
                  </Text>
                  <Text variant="small" color={colors.muted}>
                    {sel.stay.status === 'reserved'
                      ? `Arrives ${formatDate(sel.stay.from)}`
                      : sel.stay.status === 'notice'
                        ? `Leaves ${formatDate(sel.stay.to!)}`
                        : `Since ${formatDate(sel.stay.from)}`}
                  </Text>
                </View>
                <Badge label={stayStatusMeta[sel.stay.status].label} tone={stayStatusMeta[sel.stay.status].tone} />
              </Card>
            )}
            {sel.status === 'notice' && (
              <Banner tone="warning" icon="information-circle-outline" title="You can find the next tenant now" message="A bed on notice still counts as occupied until the tenant leaves." />
            )}
            {sel.status === 'blocked' && sel.bed.blocked && (
              <Banner tone="neutral" icon="construct-outline" title={sel.bed.blocked.reason} message={`Blocked since ${formatDate(sel.bed.blocked.since)}`} />
            )}
            {sel.status === 'vacant' && (
              <View style={{ gap: space.sm }}>
                <Field label="Block this bed (optional)" placeholder="Reason, e.g. under repair" value={blockReason} onChangeText={setBlockReason} />
                <Button
                  label="Block bed"
                  variant="secondary"
                  icon="lock-closed-outline"
                  onPress={async () => {
                    const ok = await confirm({
                      title: 'Block this bed?',
                      message: 'It will be shown as Blocked and cannot be given to a tenant until you make it available again.',
                      confirmLabel: 'Block bed',
                    });
                    if (!ok) return;
                    actions.toggleBlock(sel.bed.id, blockReason);
                    toast('Bed blocked');
                    setSelected(null);
                    setBlockReason('');
                  }}
                />
              </View>
            )}
          </>
        )}
      </Sheet>
    </Screen>
  );
}
