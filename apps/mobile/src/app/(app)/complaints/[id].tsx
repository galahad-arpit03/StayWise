import { formatDate } from '@staywise/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Badge, Button, Card, EmptyState, Field, Icon, Screen, Section, Text, useFeedback } from '@/components/ui';
import { useSessionInfo, useStore } from '@/data/store';
import type { ComplaintStatus } from '@/data/types';
import { complaintCategoryMeta, complaintStatusMeta } from '@/lib/labels';
import { colors, space, tones } from '@/theme';

export default function ComplaintDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const [note, setNote] = useState('');
  // Tenants see only their own requests; staff see those of the PGs they work for.
  const c = db.complaints.find((x) => x.id === id && (info.role === 'tenant' ? x.tenantId === info.tenantId : info.staffPgIds.includes(x.pgId)));

  if (!c) {
    return (
      <Screen title="Complaint" back>
        <Card>
          <EmptyState icon="construct-outline" title="Not found" />
        </Card>
      </Screen>
    );
  }

  const isTenant = info.role === 'tenant';
  const tenant = db.tenants.find((t) => t.id === c.tenantId)!;
  const bed = db.beds.find((b) => b.id === c.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const st = complaintStatusMeta[c.status];
  const cat = complaintCategoryMeta[c.category];

  const updateTo = (status: ComplaintStatus, fallback: string) => {
    actions.updateComplaint(c.id, status, note.trim() || fallback);
    setNote('');
    toast(status === 'resolved' ? 'Marked as resolved. The tenant has been told.' : 'Update sent to the tenant');
  };

  return (
    <Screen title={c.title} back maxWidth={760}>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Badge label={st.label} tone={st.tone} />
        <Badge label={cat.label} tone="neutral" icon={cat.icon} />
        <Badge label={`Raised ${formatDate(c.createdAt)}`} tone="neutral" icon="calendar-outline" dot={false} />
      </View>

      <Card style={{ gap: space.md }}>
        {!isTenant && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar name={tenant.name} size={36} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color={colors.ink}>
                {tenant.name}
              </Text>
              <Text variant="small" color={colors.muted}>
                Room {room.number}, bed {bed.label}
              </Text>
            </View>
          </View>
        )}
        <Text variant="body" color={colors.text}>
          {c.description}
        </Text>
      </Card>

      <Section title="Updates">
        <Card style={{ gap: 0 }}>
          {c.updates.map((u, i) => {
            const last = i === c.updates.length - 1;
            return (
              <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
                <View style={{ alignItems: 'center', width: 20 }}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 5, backgroundColor: last ? tones[st.tone].fg : colors.borderStrong }} />
                  {!last && <View style={{ flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 }} />}
                </View>
                <View style={{ flex: 1, paddingBottom: last ? 0 : space.lg }}>
                  <Text variant="bodyStrong" color={colors.ink}>
                    {u.text}
                  </Text>
                  <Text variant="small" color={colors.muted}>
                    {u.by} · {formatDate(u.at)}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      </Section>

      {!isTenant && c.status !== 'resolved' && (
        <Card style={{ gap: space.md }}>
          <Field label="Update for the tenant" multiline placeholder="e.g. Electrician will come at 4 pm today" value={note} onChangeText={setNote} />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {c.status === 'open' && (
              <Button label="Start work" variant="secondary" icon="hammer-outline" style={{ flex: 1 }} onPress={() => updateTo('in_progress', 'Work has started on this.')} />
            )}
            {c.status === 'in_progress' && note.trim() && (
              <Button label="Send update" variant="secondary" style={{ flex: 1 }} onPress={() => updateTo('in_progress', '')} />
            )}
            <Button label="Mark resolved" icon="checkmark" style={{ flex: 1 }} onPress={() => updateTo('resolved', 'This has been fixed.')} />
          </View>
        </Card>
      )}
      {isTenant && c.status === 'resolved' && (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="checkmark-circle" size={24} color={colors.success} />
          <Text variant="body" color={colors.text} style={{ flex: 1 }}>
            Marked as fixed. If the problem is back, raise a new request.
          </Text>
        </Card>
      )}
    </Screen>
  );
}
