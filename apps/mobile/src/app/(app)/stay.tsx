import { formatDate, formatINR } from '@staywise/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { NoticeSheet } from '@/components/notice-sheet';
import { Badge, Banner, Button, Card, EmptyState, KeyValue, List, ListItem, Screen, Section, Text, useFeedback } from '@/components/ui';
import { noticeCheck } from '@/data/logic';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { DocKind } from '@/data/types';
import { docKindMeta, docStatusMeta, roomTypeLabel, stayStatusMeta } from '@/lib/labels';
import { colors, space } from '@/theme';

export default function MyStay() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const params = useLocalSearchParams<{ section?: string }>();
  const [noticeOpen, setNoticeOpen] = useState(false);
  const stay = info.tenantId ? tenantStay(db, info.tenantId) : undefined;

  if (!stay) {
    return (
      <Screen title="My stay" back>
        <Card>
          <EmptyState icon="bed-outline" title="No stay found" />
        </Card>
      </Screen>
    );
  }

  const pg = db.pgs.find((p) => p.id === stay.pgId)!;
  const bed = db.beds.find((b) => b.id === stay.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const meta = stayStatusMeta[stay.status];

  const rules = (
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
  );

  return (
    <Screen title="My stay" subtitle={pg.name} back maxWidth={760}>
      {params.section === 'rules' && rules}
      <Card style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm }}>
          <Text variant="h2" color={colors.ink}>
            Room {room.number}, bed {bed.label}
          </Text>
          <Badge label={meta.label} tone={meta.tone} />
        </View>
        <KeyValue label="Room type" value={`${roomTypeLabel[room.type]}${room.ac ? ', AC' : ''}`} />
        <KeyValue label="Moved in" value={formatDate(stay.from)} />
        {stay.to && <KeyValue label={stay.status === 'closed' ? 'Moved out' : 'Leaving on'} value={formatDate(stay.to)} />}
        <KeyValue label="Monthly rent" value={formatINR(stay.rent)} />
        <KeyValue label="Deposit paid" value={formatINR(stay.deposit)} />
        <KeyValue label="Rent due by" value={`${pg.dueDay}th of each month`} />
        <KeyValue label="Notice period" value={`${pg.noticeDays} days`} />
      </Card>

      {stay.status === 'notice' && stay.to && (
        <Banner tone="warning" icon="exit-outline" title={`You are moving out on ${formatDate(stay.to)}`} message="On your last day the manager checks the room with you, then prepares your deposit refund. You will see every deduction." />
      )}
      {stay.settlement && (
        <Section title="Deposit settlement">
          <Card style={{ gap: 2 }}>
            <KeyValue label="Deposit" value={formatINR(stay.deposit)} />
            {!!stay.settlement.credit && <KeyValue label="Advance credit" value={formatINR(stay.settlement.credit)} />}
            {stay.settlement.deductions.map((d) => (
              <KeyValue key={d.label} label={d.label} value={`−${formatINR(d.amount)}`} tone={colors.danger} />
            ))}
            <KeyValue label="Refund" value={formatINR(stay.settlement.refund)} strong tone={colors.success} />
            {stay.settlement.stillDue > 0 && <KeyValue label="Left to pay at move-out" value={formatINR(stay.settlement.stillDue)} strong tone={colors.danger} />}
          </Card>
        </Section>
      )}

      <Section title="Documents">
        <List>
          {(Object.keys(docKindMeta) as DocKind[]).map((k, i, arr) => {
            const st = stay.documents[k];
            const m = docStatusMeta[st];
            return (
              <ListItem
                key={k}
                icon={docKindMeta[k].icon}
                iconTone={m.tone === 'danger' ? 'danger' : m.tone === 'success' ? 'success' : 'info'}
                title={docKindMeta[k].label}
                meta={
                  <View style={{ marginTop: 4 }}>
                    <Badge label={m.label} tone={m.tone} />
                  </View>
                }
                right={
                  st === 'missing' || st === 'rejected' ? (
                    <Button
                      label="Upload"
                      size="sm"
                      variant="soft"
                      icon="cloud-upload-outline"
                      onPress={() => {
                        actions.setDocument(stay.id, k, 'uploaded');
                        toast(`${docKindMeta[k].label} uploaded. The manager will verify it.`);
                      }}
                    />
                  ) : undefined
                }
                last={i === arr.length - 1}
              />
            );
          })}
        </List>
        <Text variant="small" color={colors.muted}>
          Documents are private. Only the owner and permitted managers can see them.
        </Text>
      </Section>

      {params.section !== 'rules' && rules}

      {stay.status === 'active' && (
        <Section title="Moving out">
          <Card style={{ gap: space.sm }}>
            <Text variant="body" color={colors.muted}>
              Planning to leave? Give notice here. {pg.name} needs {pg.noticeDays} days’ notice.
            </Text>
            <Button label="Give notice" variant="secondary" icon="exit-outline" onPress={() => setNoticeOpen(true)} />
          </Card>
        </Section>
      )}

      <NoticeSheet
        open={noticeOpen}
        title="Give notice"
        onClose={() => setNoticeOpen(false)}
        noticeDays={pg.noticeDays}
        check={(date) => noticeCheck(stay, pg, date)}
        onSave={(date) => {
          actions.giveNotice(stay.id, date);
          setNoticeOpen(false);
          toast(`Notice given. Your last day is ${formatDate(date)}`);
        }}
      />
    </Screen>
  );
}
