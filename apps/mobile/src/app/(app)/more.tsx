import { router, type Href } from 'expo-router';
import { Linking, View } from 'react-native';

import { ContextSwitcher } from '@/components/shell';
import { Avatar, Badge, Card, List, ListItem, Screen, Section, Text, useFeedback, type IconName } from '@/components/ui';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { roleLabel } from '@/lib/labels';
import { colors, space, type Tone } from '@/theme';

interface Item {
  icon: IconName;
  tone?: Tone;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

export default function More() {
  const info = useSessionInfo()!;
  const { db, logout, reset } = useStore();
  const { confirm, toast } = useFeedback();
  const isTenant = info.role === 'tenant';
  const stay = isTenant && info.tenantId ? tenantStay(db, info.tenantId) : undefined;
  const pg = stay ? db.pgs.find((p) => p.id === stay.pgId) : undefined;

  const go = (href: string) => () => router.push(href as Href);

  const manage: Item[] = isTenant
    ? [
        { icon: 'bed-outline', tone: 'brand', title: 'My stay and documents', subtitle: 'Bed, dates, deposit, ID proof', onPress: go('/stay') },
        { icon: 'receipt-outline', tone: 'success', title: 'Payments and receipts', onPress: go('/payments') },
        { icon: 'document-text-outline', tone: 'info', title: 'House rules', subtitle: pg?.name, onPress: go('/stay?section=rules') },
        ...(pg ? [{ icon: 'call-outline' as IconName, tone: 'neutral' as Tone, title: 'Call the PG', subtitle: pg.phone, onPress: () => Linking.openURL(`tel:${pg.phone.replace(/\s/g, '')}`) }] : []),
      ]
    : [
        { icon: 'construct-outline', tone: 'warning', title: 'Complaints', onPress: go('/complaints') },
        { icon: 'megaphone-outline', tone: 'brand', title: 'Notices', onPress: go('/notices') },
        { icon: 'notifications-outline', tone: 'info', title: 'Notifications', onPress: go('/notifications') },
        ...(info.isOwner
          ? ([
              { icon: 'business-outline', tone: 'brand', title: 'My PGs', subtitle: `${info.pgs.length} PGs · rooms, rent and rules`, onPress: go('/pgs') },
              { icon: 'people-circle-outline', tone: 'violet', title: 'Managers and invitations', onPress: go('/staff') },
            ] as Item[])
          : [{ icon: 'business-outline', tone: 'brand', title: 'PG details', subtitle: 'Rent, rules and UPI ID', onPress: go(`/pgs/${info.pgs[0]?.id}`) } as Item]),
      ];

  return (
    <Screen eyebrow={isTenant ? undefined : <ContextSwitcher />} title={isTenant ? 'Profile' : 'More'} maxWidth={720}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Avatar name={info.user.name} size={56} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h2" color={colors.ink}>
            {info.user.name}
          </Text>
          <Text variant="small" color={colors.muted}>
            {info.user.phone} · {info.user.email}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
            {info.user.assignments.map((a) => (
              <Badge key={a.role} label={`${roleLabel[a.role]}${a.pgIds.length > 1 ? ` · ${a.pgIds.length} PGs` : ''}`} tone={a.role === info.role ? 'brand' : 'neutral'} dot={false} />
            ))}
          </View>
        </View>
      </Card>

      <Section title={isTenant ? 'Your stay' : 'Manage'}>
        <List>
          {manage.map((m, i) => (
            <ListItem key={m.title} icon={m.icon} iconTone={m.tone} title={m.title} subtitle={m.subtitle} onPress={m.onPress} last={i === manage.length - 1} />
          ))}
        </List>
      </Section>

      <Section title="App">
        <List>
          <ListItem icon="language-outline" iconTone="neutral" title="Language" subtitle="English · हिन्दी coming soon" chevron={false} />
          <ListItem icon="shield-checkmark-outline" iconTone="neutral" title="Privacy and security" subtitle="Your data is visible only to people you work with" chevron={false} />
          <ListItem
            icon="refresh-outline"
            iconTone="neutral"
            title="Reset sample data"
            subtitle="Undo every change made in this demo"
            onPress={async () => {
              const ok = await confirm({ title: 'Reset sample data?', message: 'Every payment, tenant and notice you added in this demo will be removed.', confirmLabel: 'Reset', destructive: true });
              if (ok) {
                reset();
                toast('Sample data reset');
              }
            }}
          />
          <ListItem
            icon="log-out-outline"
            iconTone="danger"
            title="Sign out"
            onPress={async () => {
              const ok = await confirm({ title: 'Sign out?', message: 'You will need a code to sign in again.', confirmLabel: 'Sign out' });
              if (ok) {
                logout();
                router.replace('/login');
              }
            }}
            last
          />
        </List>
      </Section>
      <Text variant="small" color={colors.subtle} align="center">
        StayWise · sample version
      </Text>
    </Screen>
  );
}
