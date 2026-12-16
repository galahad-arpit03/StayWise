import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { TenantListItem } from '@/components/domain';
import { ContextSwitcher, NotificationBell } from '@/components/shell';
import { Button, Card, Chips, EmptyState, Field, List, Screen } from '@/components/ui';
import { tenantRows } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';

type Filter = 'current' | 'late' | 'reserved' | 'notice' | 'past';

export default function Tenants() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const params = useLocalSearchParams<{ filter?: Filter }>();
  const [filter, setFilter] = useState<Filter>(params.filter ?? 'current');
  useEffect(() => {
    if (params.filter) setFilter(params.filter);
  }, [params.filter]);
  const [q, setQ] = useState('');

  const rows = useMemo(() => tenantRows(db, info.pgIds), [db, info.pgIds]);
  const counts = {
    current: rows.filter((r) => r.stay.status === 'active' || r.stay.status === 'notice').length,
    late: rows.filter((r) => r.worst === 'late' && r.stay.status !== 'closed').length,
    reserved: rows.filter((r) => r.stay.status === 'reserved').length,
    notice: rows.filter((r) => r.stay.status === 'notice').length,
    past: rows.filter((r) => r.stay.status === 'closed').length,
  };

  const shown = rows
    .filter((r) => {
      if (filter === 'current') return r.stay.status === 'active' || r.stay.status === 'notice';
      if (filter === 'late') return r.worst === 'late' && r.stay.status !== 'closed';
      if (filter === 'reserved') return r.stay.status === 'reserved';
      if (filter === 'notice') return r.stay.status === 'notice';
      return r.stay.status === 'closed';
    })
    .filter((r) => {
      if (!q.trim()) return true;
      const s = q.trim().toLowerCase();
      return r.tenant.name.toLowerCase().includes(s) || r.room.number.includes(s) || r.tenant.phone.replace(/\s/g, '').includes(s.replace(/\s/g, ''));
    })
    .sort((a, b) => (filter === 'late' ? b.balance - a.balance : a.room.number.localeCompare(b.room.number) || a.bed.label.localeCompare(b.bed.label)));

  return (
    <Screen
      eyebrow={<ContextSwitcher />}
      title="Tenants"
      subtitle={`${counts.current} living here now`}
      actions={
        <>
          <NotificationBell />
          <Button label="Add" icon="person-add-outline" size="sm" onPress={() => router.push('/tenants/new')} />
        </>
      }>
      <Field icon="search" placeholder="Search by name, room or phone" value={q} onChangeText={setQ} returnKeyType="search" />
      <Chips<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'current', label: 'Living here', count: counts.current },
          { value: 'late', label: 'Late rent', count: counts.late },
          { value: 'reserved', label: 'Arriving', count: counts.reserved },
          { value: 'notice', label: 'On notice', count: counts.notice },
          { value: 'past', label: 'Moved out', count: counts.past },
        ]}
      />
      {shown.length === 0 ? (
        <Card>
          <EmptyState
            icon="people-outline"
            title={q ? 'No tenants match your search' : 'No tenants here'}
            message={q ? 'Check the spelling, or search by room number.' : 'Tenants will appear here when they match this filter.'}
          />
        </Card>
      ) : (
        <List>
          {shown.map((r, i) => (
            <TenantListItem key={r.stay.id} row={r} showPg={info.pgIds.length > 1} last={i === shown.length - 1} />
          ))}
        </List>
      )}
    </Screen>
  );
}
