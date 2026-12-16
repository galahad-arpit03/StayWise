import { daysBetween, formatDate } from '@staywise/shared';
import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Card, EmptyState, Icon, Screen, Text, type IconName } from '@/components/ui';
import { today } from '@/data/logic';
import { useSessionInfo, useStore } from '@/data/store';
import type { AppNotification } from '@/data/types';
import { colors, radius, space, tones, type Tone } from '@/theme';

const iconFor: Record<AppNotification['icon'], { icon: IconName; tone: Tone }> = {
  payment: { icon: 'wallet-outline', tone: 'success' },
  complaint: { icon: 'construct-outline', tone: 'warning' },
  notice: { icon: 'megaphone-outline', tone: 'brand' },
  tenant: { icon: 'person-outline', tone: 'info' },
  handover: { icon: 'swap-horizontal-outline', tone: 'violet' },
};

const when = (d: string) => {
  const n = daysBetween(d, today());
  return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : formatDate(d, { year: false });
};

export default function Notifications() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const list = db.notifications.filter((n) => n.userId === info.user.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = list.filter((n) => !n.read).length;

  return (
    <Screen
      title="Notifications"
      subtitle={unread ? `${unread} unread` : 'You are up to date'}
      back={info.role === 'tenant' ? '/home' : '/today'}
      maxWidth={720}
      actions={unread > 0 ? <Button label="Mark all read" size="sm" variant="ghost" onPress={() => actions.markAllRead(info.user.id)} /> : undefined}>
      {list.length === 0 ? (
        <Card>
          <EmptyState icon="notifications-outline" title="No notifications" />
        </Card>
      ) : (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {list.map((n, i) => {
            const m = iconFor[n.icon];
            return (
              <Pressable
                key={n.id}
                onPress={() => {
                  actions.markRead(n.id);
                  if (n.href) router.push(n.href as Href);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  gap: space.md,
                  padding: space.lg,
                  backgroundColor: pressed ? colors.surfaceAlt : n.read ? colors.surface : '#F6FBFA',
                  borderBottomWidth: i === list.length - 1 ? 0 : 1,
                  borderBottomColor: colors.border,
                })}>
                <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: tones[m.tone].bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={m.icon} size={19} color={tones[m.tone].fg} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <Text variant="bodyStrong" color={colors.ink} style={{ flex: 1 }}>
                      {n.title}
                    </Text>
                    <Text variant="small" color={colors.subtle}>
                      {when(n.at)}
                    </Text>
                  </View>
                  <Text variant="small" color={colors.text}>
                    {n.body}
                  </Text>
                </View>
                {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: 6 }} />}
              </Pressable>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
