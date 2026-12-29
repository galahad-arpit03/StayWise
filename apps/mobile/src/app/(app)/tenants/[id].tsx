import { formatDate, formatINR } from '@staywise/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Amount, DueRow, PaymentRow } from '@/components/domain';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  KeyValue,
  List,
  ListItem,
  Screen,
  Section,
  Text,
  useFeedback,
  useIsWide,
} from '@/components/ui';
import { creditForStay, dueBalance, noticeCheck } from '@/data/logic';
import { duesForStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { DocKind } from '@/data/types';
import { docKindMeta, docStatusMeta, stayStatusMeta } from '@/lib/labels';
import { NoticeSheet } from '@/components/notice-sheet';
import { colors, space } from '@/theme';

export default function TenantProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const wide = useIsWide();
  const [noticeOpen, setNoticeOpen] = useState(false);

  const tenant = db.tenants.find((t) => t.id === id);
  const stays = db.stays.filter((s) => s.tenantId === id && info.pgIds.includes(s.pgId)).sort((a, b) => b.from.localeCompare(a.from));
  const stay = stays.find((s) => s.status !== 'closed') ?? stays[0];

  if (!tenant || !stay) {
    return (
      <Screen title="Tenant" back>
        <Card>
          <EmptyState icon="person-outline" title="Tenant not found" message="They may belong to a PG you cannot see in this role." />
        </Card>
      </Screen>
    );
  }

  const pg = db.pgs.find((p) => p.id === stay.pgId)!;
  const bed = db.beds.find((b) => b.id === stay.bedId)!;
  const room = db.rooms.find((r) => r.id === bed.roomId)!;
  const dues = duesForStay(db, stay.id);
  const credit = creditForStay(db, stay);
  const balance = dues.reduce((s, d) => s + dueBalance(d), 0);
  const payments = db.payments.filter((p) => p.stayId === stay.id).sort((a, b) => b.date.localeCompare(a.date));
  const meta = stayStatusMeta[stay.status];
  const phoneDigits = tenant.phone.replace(/\D/g, '');

  const left = (
    <>
      <Card style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar name={tenant.name} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="h2" color={colors.ink}>
              {tenant.name}
            </Text>
            <Text variant="body" color={colors.muted}>
              {tenant.occupation}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Badge label={meta.label} tone={meta.tone} />
              <Badge label={`Room ${room.number} · Bed ${bed.label}`} tone="neutral" icon="bed-outline" />
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Call" icon="call-outline" variant="secondary" size="sm" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:+${phoneDigits}`)} />
          <Button
            label="WhatsApp"
            icon="logo-whatsapp"
            variant="secondary"
            size="sm"
            style={{ flex: 1 }}
            onPress={() => Linking.openURL(`https://wa.me/${phoneDigits}`)}
          />
          {((stay.status !== 'closed' && stay.status !== 'reserved') || balance > 0) && (
            <Button label="Payment" icon="add" size="sm" style={{ flex: 1 }} onPress={() => router.push(`/money/record?stay=${stay.id}`)} />
          )}
        </View>
      </Card>

      {stay.status === 'reserved' && (
        <Banner
          tone="violet"
          icon="log-in-outline"
          title={`Arriving on ${formatDate(stay.from)}`}
          message="When they arrive, hand over the keys, note the room condition, then check them in."
          action={
            <Button
              label="Check in"
              size="sm"
              onPress={async () => {
                const ok = await confirm({
                  title: `Check in ${tenant.name}?`,
                  message: `Their stay starts today and rent will be charged from today. Bed ${room.number}-${bed.label} becomes Occupied.`,
                  confirmLabel: 'Check in',
                });
                if (ok) {
                  actions.checkIn(stay.id);
                  toast(`${tenant.name} checked in`);
                }
              }}
            />
          }
        />
      )}
      {stay.status === 'notice' && stay.to && (
        <Banner
          tone="warning"
          icon="exit-outline"
          title={`Moving out on ${formatDate(stay.to)}`}
          message={`Notice given on ${formatDate(stay.noticeGivenOn!)}.`}
          action={<Button label="Settle" size="sm" onPress={() => router.push(`/move-out/${stay.id}`)} />}
        />
      )}

      <Section title="Rent and dues">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <View style={{ flex: 1 }}>
            <Text variant="small" color={colors.muted}>
              Balance due
            </Text>
            <Amount value={balance} size="lg" color={balance > 0 ? colors.danger : colors.success} />
            {credit > 0 && (
              <Text variant="small" color={colors.muted}>
                Advance credit: {formatINR(credit)}
              </Text>
            )}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="small" color={colors.muted}>
              Monthly rent
            </Text>
            <Text variant="h3" color={colors.ink} tabular>
              {formatINR(stay.rent)}
            </Text>
          </View>
        </Card>
        {dues.length > 0 ? (
          <List>
            {dues.slice(0, 6).map((d, i) => (
              <DueRow key={d.id} due={d} last={i === Math.min(dues.length, 6) - 1} />
            ))}
          </List>
        ) : (
          <Card>
            <Text variant="body" color={colors.muted}>
              No dues yet. Rent starts when the tenant checks in.
            </Text>
          </Card>
        )}
      </Section>

      <Section title="Payments">
        {payments.length ? (
          <List>
            {payments.slice(0, 8).map((p, i) => (
              <PaymentRow key={p.id} payment={p} last={i === Math.min(payments.length, 8) - 1} onPress={() => router.push(`/receipt/${p.id}`)} />
            ))}
          </List>
        ) : (
          <Card>
            <Text variant="body" color={colors.muted}>
              No payments yet.
            </Text>
          </Card>
        )}
      </Section>
    </>
  );

  const right = (
    <>
      <Section title="Stay">
        <Card style={{ gap: 2 }}>
          <KeyValue label="PG" value={pg.name} />
          <KeyValue label="Room" value={`${room.number}, bed ${bed.label}`} />
          <KeyValue label={stay.status === 'reserved' ? 'Arrives' : 'Moved in'} value={formatDate(stay.from)} />
          {stay.to && <KeyValue label={stay.status === 'closed' ? 'Moved out' : 'Leaving'} value={formatDate(stay.to)} />}
          <KeyValue label="Rent" value={`${formatINR(stay.rent)} / month`} />
          <KeyValue label="Deposit" value={formatINR(stay.deposit)} />
        </Card>
      </Section>

      {stay.settlement && (
        <Section title="Move-out settlement">
          <Card style={{ gap: 2 }}>
            <KeyValue label="Deposit held" value={formatINR(stay.deposit)} />
            {!!stay.settlement.credit && <KeyValue label="Advance credit" value={formatINR(stay.settlement.credit)} />}
            {stay.settlement.deductions.map((d) => (
              <KeyValue key={d.label} label={d.label} value={`−${formatINR(d.amount)}`} />
            ))}
            <KeyValue label="Refunded" value={formatINR(stay.settlement.refund)} strong tone={colors.success} />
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
                  st === 'uploaded' ? (
                    <Button
                      label="Verify"
                      size="sm"
                      variant="soft"
                      onPress={() => {
                        actions.setDocument(stay.id, k, 'verified');
                        toast(`${docKindMeta[k].label} verified`);
                      }}
                    />
                  ) : st === 'missing' ? (
                    <Button
                      label="Upload"
                      size="sm"
                      variant="secondary"
                      icon="cloud-upload-outline"
                      onPress={() => {
                        actions.setDocument(stay.id, k, 'uploaded');
                        toast(`${docKindMeta[k].label} uploaded`);
                      }}
                    />
                  ) : undefined
                }
                last={i === arr.length - 1}
              />
            );
          })}
        </List>
      </Section>

      <Section title="Contact">
        <Card style={{ gap: 2 }}>
          <KeyValue label="Phone" value={tenant.phone} />
          <KeyValue label="Email" value={tenant.email} />
          <KeyValue label="Emergency" value={tenant.emergencyName} />
          <KeyValue label="Emergency phone" value={tenant.emergencyPhone} />
        </Card>
      </Section>

      {(stay.status === 'active' || stay.status === 'notice') && (
        <Section title="Move-out">
          <Card style={{ gap: space.sm }}>
            {stay.status === 'active' ? (
              <>
                <Text variant="body" color={colors.muted}>
                  Record the tenant’s notice. The bed shows On notice so you can find the next tenant early.
                </Text>
                <Button label="Record notice" variant="secondary" icon="calendar-outline" onPress={() => setNoticeOpen(true)} />
              </>
            ) : (
              <>
                <Button label="Prepare settlement" icon="calculator-outline" onPress={() => router.push(`/move-out/${stay.id}`)} />
                <Button
                  label="Withdraw notice"
                  variant="ghost"
                  onPress={async () => {
                    const ok = await confirm({
                      title: 'Withdraw notice?',
                      message: `${tenant.name} will stay on, and the bed goes back to Occupied.`,
                      confirmLabel: 'Withdraw notice',
                    });
                    if (ok) {
                      actions.withdrawNotice(stay.id);
                      toast('Notice withdrawn');
                    }
                  }}
                />
              </>
            )}
          </Card>
        </Section>
      )}
    </>
  );

  return (
    <Screen title={tenant.name} subtitle={`${pg.name} · Room ${room.number}`} back>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.3, gap: space.lg }}>{left}</View>
          <View style={{ flex: 1, gap: space.lg }}>{right}</View>
        </View>
      ) : (
        <>
          {left}
          {right}
        </>
      )}
      <NoticeSheet
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        noticeDays={pg.noticeDays}
        onSave={(date) => {
          actions.giveNotice(stay.id, date);
          setNoticeOpen(false);
          toast(`Notice recorded. Leaving on ${formatDate(date)}`);
        }}
        check={(date) => noticeCheck(stay, pg, date)}
      />
    </Screen>
  );
}
