import { formatDate } from '@staywise/shared';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ContextSwitcher, NotificationBell } from '@/components/shell';
import { Badge, Button, Card, EmptyState, Icon, IconButton, Screen, Text, useFeedback } from '@/components/ui';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, space } from '@/theme';

export default function Notices() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const isTenant = info.role === 'tenant';
  const pgIds = isTenant && info.tenantId ? [tenantStay(db, info.tenantId)?.pgId].filter(Boolean) : info.pgIds;
  const notices = db.notices
    .filter((n) => pgIds.includes(n.pgId))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at));

  return (
    <Screen
      eyebrow={isTenant ? undefined : <ContextSwitcher />}
      title="Notices"
      subtitle={isTenant ? 'Announcements from your PG' : 'Every tenant in the PG gets a notification.'}
      actions={
        <>
          <NotificationBell />
          {!isTenant && <Button label="Post notice" icon="add" size="sm" onPress={() => router.push('/notices/new')} />}
        </>
      }>
      {notices.length === 0 ? (
        <Card>
          <EmptyState icon="megaphone-outline" title="No notices yet" message={isTenant ? 'Notices from your PG will show here.' : 'Post water cuts, rule changes or events for your tenants.'} />
        </Card>
      ) : (
        notices.map((n) => (
          <Card key={n.id} style={[{ gap: space.sm }, n.pinned && { borderColor: colors.brandTint, backgroundColor: '#FBFEFD' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: n.pinned ? colors.brand : colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={n.pinned ? 'pin' : 'megaphone-outline'} size={19} color={n.pinned ? colors.inverse : colors.brand} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="h3" color={colors.ink}>
                  {n.title}
                </Text>
                <Text variant="small" color={colors.muted}>
                  {n.postedBy} · {formatDate(n.at)}
                  {info.pgIds.length > 1 && !isTenant ? ` · ${db.pgs.find((p) => p.id === n.pgId)?.name}` : ''}
                </Text>
              </View>
              {n.pinned && <Badge label="Pinned" tone="brand" dot={false} />}
              {!isTenant && (
                <IconButton
                  icon="trash-outline"
                  label="Delete notice"
                  size={34}
                  color={colors.muted}
                  onPress={async () => {
                    const ok = await confirm({ title: 'Delete this notice?', message: `“${n.title}” will be removed for all tenants.`, confirmLabel: 'Delete', destructive: true });
                    if (ok) {
                      actions.deleteNotice(n.id);
                      toast('Notice deleted');
                    }
                  }}
                />
              )}
            </View>
            <Text variant="body" color={colors.text} style={{ marginLeft: 52 }}>
              {n.body}
            </Text>
          </Card>
        ))
      )}
    </Screen>
  );
}
