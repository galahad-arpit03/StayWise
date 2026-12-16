import { daysBetween, formatDate } from '@staywise/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ContextSwitcher, NotificationBell } from '@/components/shell';
import { Badge, Button, Card, Chips, EmptyState, List, ListItem, Screen } from '@/components/ui';
import { today } from '@/data/logic';
import { useSessionInfo, useStore } from '@/data/store';
import type { ComplaintStatus } from '@/data/types';
import { complaintCategoryMeta, complaintStatusMeta } from '@/lib/labels';

type Filter = 'active' | ComplaintStatus | 'all';

export default function Complaints() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const isTenant = info.role === 'tenant';
  const [filter, setFilter] = useState<Filter>('active');

  const all = db.complaints
    .filter((c) => (isTenant ? c.tenantId === info.tenantId : info.pgIds.includes(c.pgId)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = all.filter((c) => (filter === 'all' ? true : filter === 'active' ? c.status !== 'resolved' : c.status === filter));
  const count = (s: ComplaintStatus) => all.filter((c) => c.status === s).length;

  return (
    <Screen
      eyebrow={isTenant ? undefined : <ContextSwitcher />}
      title={isTenant ? 'Requests' : 'Complaints'}
      subtitle={isTenant ? 'Report a problem and follow it until it is fixed.' : `${count('open') + count('in_progress')} open`}
      actions={
        <>
          <NotificationBell />
          {isTenant && <Button label="New request" icon="add" size="sm" onPress={() => router.push('/complaints/new')} />}
        </>
      }>
      <Chips<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: 'Not resolved', count: count('open') + count('in_progress') },
          { value: 'open', label: 'Open', count: count('open') },
          { value: 'in_progress', label: 'In progress', count: count('in_progress') },
          { value: 'resolved', label: 'Resolved', count: count('resolved') },
          { value: 'all', label: 'All' },
        ]}
      />
      {shown.length === 0 ? (
        <Card>
          <EmptyState
            icon="construct-outline"
            title={isTenant ? 'No requests here' : 'No complaints here'}
            message={isTenant ? 'If something in your room needs fixing, raise a request and the manager will be told.' : 'Complaints from tenants will appear here.'}
            action={isTenant ? <Button label="Raise a request" icon="add" onPress={() => router.push('/complaints/new')} /> : undefined}
          />
        </Card>
      ) : (
        <List>
          {shown.map((c, i) => {
            const st = complaintStatusMeta[c.status];
            const cat = complaintCategoryMeta[c.category];
            const tenant = db.tenants.find((t) => t.id === c.tenantId);
            const bed = db.beds.find((b) => b.id === c.bedId);
            const room = db.rooms.find((r) => r.id === bed?.roomId);
            const age = daysBetween(c.createdAt, today());
            return (
              <ListItem
                key={c.id}
                icon={cat.icon}
                iconTone={c.status === 'resolved' ? 'success' : c.status === 'open' ? 'danger' : 'warning'}
                title={c.title}
                subtitle={`${isTenant ? '' : `${tenant?.name} · Room ${room?.number} · `}${cat.label} · ${age === 0 ? 'today' : age === 1 ? 'yesterday' : `${formatDate(c.createdAt, { year: false })}`}`}
                meta={
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge label={st.label} tone={st.tone} />
                    {c.status !== 'resolved' && age >= 3 && <Badge label={`${age} days old`} tone="neutral" icon="time-outline" />}
                  </View>
                }
                onPress={() => router.push(`/complaints/${c.id}`)}
                last={i === shown.length - 1}
              />
            );
          })}
        </List>
      )}
    </Screen>
  );
}
