import { addDays, formatDate, formatINR, formatINRCompact, formatMonth, monthKey } from '@staywise/shared';
import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Amount, PaymentRow } from '@/components/domain';
import { ContextSwitcher, NotificationBell } from '@/components/shell';
import { Badge, Card, Icon, List, ListItem, Progress, Screen, Section, StatTile, Text, useIsWide, type IconName } from '@/components/ui';
import { today } from '@/data/logic';
import { bedViews, cashPositions, moneySummary, occupancy } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { firstName, greeting } from '@/lib/labels';
import { colors, radius, space, tones, type Tone } from '@/theme';

export default function Today() {
  const info = useSessionInfo()!;
  const { db } = useStore();
  const wide = useIsWide();
  const now = today();

  const data = useMemo(() => {
    const beds = bedViews(db, info.pgIds);
    const occ = occupancy(beds);
    const money = moneySummary(db, info.pgIds);
    const cash = cashPositions(db, info.pgIds);
    const handoversToConfirm = db.handovers.filter((h) => info.pgIds.includes(h.pgId) && h.status === 'recorded');
    const arrivals = db.stays.filter((s) => info.pgIds.includes(s.pgId) && s.status === 'reserved' && s.from <= addDays(now, 7));
    const departures = db.stays.filter((s) => info.pgIds.includes(s.pgId) && s.status === 'notice' && s.to && s.to <= addDays(now, 21));
    const complaints = db.complaints.filter((c) => info.pgIds.includes(c.pgId) && c.status !== 'resolved');
    const recent = db.payments.filter((p) => info.pgIds.includes(p.pgId) && p.status === 'confirmed').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const perPg = info.pgs.map((pg) => {
      const m = moneySummary(db, [pg.id]);
      const o = occupancy(beds.filter((b) => b.pg.id === pg.id));
      return { pg, m, o };
    });
    return { occ, money, cash, handoversToConfirm, arrivals, departures, complaints, recent, perPg };
  }, [db, info.pgIds, info.pgs, now]);

  const tenantName = (id: string) => db.tenants.find((t) => t.id === id)?.name ?? '';

  type Task = { icon: IconName; tone: Tone; title: string; detail: string; href: string; count: number };
  const allTasks: Task[] = [
    {
      icon: 'phone-portrait-outline',
      tone: 'warning',
      title: 'UPI payments to confirm',
      detail: `${formatINR(data.money.submittedAmount)} reported by tenants. Check your bank first.`,
      href: '/money?tab=confirm',
      count: data.money.submitted.length,
    },
    {
      icon: 'alert-circle-outline',
      tone: 'danger',
      title: 'Late rent',
      detail: `${data.money.lateTenants} tenant${data.money.lateTenants === 1 ? '' : 's'} owe ${formatINR(data.money.lateAmount)}`,
      href: '/money?tab=dues&filter=late',
      count: data.money.lateTenants,
    },
    ...(info.isOwner
      ? ([
          {
            icon: 'swap-horizontal-outline',
            tone: 'violet',
            title: 'Cash handovers to confirm',
            detail: `${formatINR(data.handoversToConfirm.reduce((s, h) => s + h.amount, 0))} from managers`,
            href: '/money?tab=cash',
            count: data.handoversToConfirm.length,
          },
        ] satisfies Task[])
      : []),
    {
      icon: 'log-in-outline',
      tone: 'violet',
      title: 'Arrivals this week',
      detail: data.arrivals.map((s) => `${tenantName(s.tenantId)} on ${formatDate(s.from, { year: false })}`).join(', ') || 'None',
      href: '/tenants?filter=reserved',
      count: data.arrivals.length,
    },
    {
      icon: 'log-out-outline',
      tone: 'warning',
      title: 'Moving out soon',
      detail: data.departures.map((s) => `${tenantName(s.tenantId)} on ${formatDate(s.to!, { year: false })}`).join(', ') || 'None',
      href: '/tenants?filter=notice',
      count: data.departures.length,
    },
    {
      icon: 'construct-outline',
      tone: 'info',
      title: 'Open complaints',
      detail: data.complaints.slice(0, 2).map((c) => c.title).join(', '),
      href: '/complaints',
      count: data.complaints.length,
    },
  ];
  const tasks = allTasks.filter((t) => t.count > 0);

  const holding = data.cash.reduce((s, c) => s + c.holding, 0);

  return (
    <Screen
      eyebrow={<ContextSwitcher />}
      title={`${greeting()}, ${firstName(info.user.name)}`}
      subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
      actions={<NotificationBell />}>
      {/* Collection hero */}
      <Card style={{ backgroundColor: colors.brand, borderColor: colors.brand, gap: space.lg }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg, justifyContent: 'space-between' }}>
          <View style={{ gap: 4 }}>
            <Text variant="smallStrong" color="#99F6E4">
              RENT COLLECTED · {formatMonth(monthKey(now)).toUpperCase()}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' }}>
              <Amount value={data.money.collected} size="xl" color={colors.inverse} />
              <Text variant="body" color="#CCFBF1">
                of {formatINR(data.money.expected)}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: space.xl }}>
            <HeroStat label="Still to collect" value={formatINRCompact(data.money.pending)} />
            <HeroStat label="Collected" value={`${Math.round(data.money.rate * 100)}%`} />
          </View>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(data.money.rate * 100)}%`, height: '100%', backgroundColor: '#5EEAD4', borderRadius: 5 }} />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <StatTile
          icon="bed-outline"
          tone="success"
          label="Vacant beds"
          value={`${data.occ.vacant}`}
          hint={`${Math.round(data.occ.rate * 100)}% occupied · ${data.occ.total} beds`}
          onPress={() => router.push('/beds?filter=vacant')}
        />
        <StatTile
          icon="alert-circle-outline"
          tone="danger"
          label="Late rent"
          value={formatINRCompact(data.money.lateAmount)}
          hint={`${data.money.lateTenants} tenants`}
          onPress={() => router.push('/money?tab=dues&filter=late')}
        />
        {info.isOwner ? (
          <StatTile icon="shield-checkmark-outline" tone="violet" label="Deposits held" value={formatINRCompact(data.money.depositsHeld)} hint="To be returned at move-out" onPress={() => router.push('/money?tab=deposits')} />
        ) : (
          <StatTile icon="cash-outline" tone="warning" label="Cash with you" value={formatINRCompact(holding)} hint="Hand over to the owner" onPress={() => router.push('/money?tab=cash')} />
        )}
        {info.isOwner && (
          <StatTile icon="cash-outline" tone="warning" label="Cash with managers" value={formatINRCompact(holding)} hint="Not yet handed over" onPress={() => router.push('/money?tab=cash')} />
        )}
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg, alignItems: 'flex-start' }}>
        <View style={{ flex: wide ? 1.4 : undefined, width: wide ? undefined : '100%', gap: space.lg }}>
          <Section title="Needs your attention">
            {tasks.length === 0 ? (
              <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xxl }}>
                <Icon name="checkmark-done-circle" size={36} color={colors.success} />
                <Text variant="h3" color={colors.ink}>
                  All caught up
                </Text>
                <Text variant="body" color={colors.muted}>
                  Nothing is waiting for you right now.
                </Text>
              </Card>
            ) : (
              <List>
                {tasks.map((t, i) => (
                  <ListItem
                    key={t.title}
                    icon={t.icon}
                    iconTone={t.tone}
                    title={t.title}
                    subtitle={t.detail}
                    right={
                      <View style={{ minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 8, backgroundColor: tones[t.tone].bg, alignItems: 'center', justifyContent: 'center' }}>
                        <Text variant="smallStrong" color={tones[t.tone].fg}>
                          {t.count}
                        </Text>
                      </View>
                    }
                    onPress={() => router.push(t.href as Href)}
                    last={i === tasks.length - 1}
                  />
                ))}
              </List>
            )}
          </Section>

          <Section title="Recent payments" action="See all" onAction={() => router.push('/money?tab=payments')}>
            <List>
              {data.recent.map((p, i) => (
                <PaymentRow key={p.id} payment={p} tenant={db.tenants.find((t) => t.id === p.tenantId)} last={i === data.recent.length - 1} onPress={() => router.push(`/receipt/${p.id}`)} />
              ))}
            </List>
          </Section>
        </View>

        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', gap: space.lg }}>
          <Section title="Quick actions">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              <QuickAction icon="person-add-outline" label="Add tenant" onPress={() => router.push('/tenants/new')} />
              <QuickAction icon="receipt-outline" label="Record payment" onPress={() => router.push('/money/record')} />
              <QuickAction icon="megaphone-outline" label="Post notice" onPress={() => router.push('/notices/new')} />
              {info.isOwner ? (
                <QuickAction icon="business-outline" label="Add PG" onPress={() => router.push('/pgs/new')} />
              ) : (
                <QuickAction icon="swap-horizontal-outline" label="Hand over cash" onPress={() => router.push('/money?tab=cash')} />
              )}
            </View>
          </Section>

          <Section title={info.pgs.length > 1 ? 'Your PGs' : 'Occupancy'}>
            <View style={{ gap: space.sm }}>
              {data.perPg.map(({ pg, m, o }) => (
                <Card key={pg.id} onPress={() => router.push(`/beds?pg=${pg.id}`)} style={{ gap: space.md }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStrong" color={colors.ink} numberOfLines={1}>
                        {pg.name}
                      </Text>
                      <Text variant="small" color={colors.muted}>
                        {pg.area}
                      </Text>
                    </View>
                    <Badge label={`${o.vacant} vacant`} tone={o.vacant ? 'success' : 'neutral'} />
                  </View>
                  <View style={{ gap: 6 }}>
                    <Row2 label="Occupied" value={`${o.occupied} of ${o.total - o.blocked} beds`} />
                    <Progress value={o.rate} tone="info" />
                  </View>
                  <View style={{ gap: 6 }}>
                    <Row2 label="Rent collected" value={`${formatINRCompact(m.collected)} of ${formatINRCompact(m.expected)}`} />
                    <Progress value={m.rate} tone="success" />
                  </View>
                </Card>
              ))}
            </View>
          </Section>
        </View>
      </View>
    </Screen>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="small" color="#99F6E4">
        {label}
      </Text>
      <Text variant="h2" color={colors.inverse} tabular>
        {value}
      </Text>
    </View>
  );
}

function Row2({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text variant="small" color={colors.muted}>
        {label}
      </Text>
      <Text variant="smallStrong" color={colors.ink} tabular>
        {value}
      </Text>
    </View>
  );
}

function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexBasis: '47%',
        flexGrow: 1,
        padding: space.md,
        borderRadius: radius.lg,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: space.sm,
      })}>
      <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={colors.brand} />
      </View>
      <Text variant="bodyStrong" color={colors.ink}>
        {label}
      </Text>
    </Pressable>
  );
}
