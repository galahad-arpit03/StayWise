import { router, usePathname, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSessionInfo, useStore } from '@/data/store';
import { roleLabel } from '@/lib/labels';
import { colors, radius, space } from '@/theme';
import { Wordmark } from './brand';
import { Avatar, Badge, Icon, IconButton, Sheet, Text, useIsWide, type IconName } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  iconActive: IconName;
  /** Shown in the phone bottom bar; others appear in the sidebar and under More. */
  tab?: boolean;
  badge?: number;
}

export function useNavItems(): NavItem[] {
  const info = useSessionInfo();
  const { db } = useStore();
  if (!info) return [];
  if (info.role === 'tenant') {
    return [
      { href: '/home', label: 'Home', icon: 'home-outline', iconActive: 'home', tab: true },
      { href: '/payments', label: 'Payments', icon: 'wallet-outline', iconActive: 'wallet', tab: true },
      { href: '/complaints', label: 'Requests', icon: 'construct-outline', iconActive: 'construct', tab: true },
      { href: '/notices', label: 'Notices', icon: 'megaphone-outline', iconActive: 'megaphone', tab: true },
      { href: '/more', label: 'Profile', icon: 'person-outline', iconActive: 'person', tab: true },
    ];
  }
  const toConfirm = db.payments.filter((p) => p.status === 'submitted' && info.pgIds.includes(p.pgId)).length;
  const openComplaints = db.complaints.filter((c) => c.status !== 'resolved' && info.pgIds.includes(c.pgId)).length;
  return [
    { href: '/today', label: 'Today', icon: 'sunny-outline', iconActive: 'sunny', tab: true },
    { href: '/beds', label: 'Beds', icon: 'grid-outline', iconActive: 'grid', tab: true },
    { href: '/tenants', label: 'Tenants', icon: 'people-outline', iconActive: 'people', tab: true },
    { href: '/money', label: 'Money', icon: 'wallet-outline', iconActive: 'wallet', tab: true, badge: toConfirm },
    { href: '/complaints', label: 'Complaints', icon: 'construct-outline', iconActive: 'construct', badge: openComplaints },
    { href: '/notices', label: 'Notices', icon: 'megaphone-outline', iconActive: 'megaphone' },
    { href: '/more', label: 'More', icon: 'menu-outline', iconActive: 'menu', tab: true },
  ];
}

/** react-native-web adds `hovered` to the Pressable state; native does not. */
const hovered = (state: object) => !!(state as { hovered?: boolean }).hovered;

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Top-level pages show the bottom bar on phones; detail pages hide it to give room for their own actions. */
function isTopLevel(pathname: string, items: NavItem[]) {
  return items.some((i) => i.href === pathname) || pathname === '/notifications';
}

export function AppShell({ children }: { children: ReactNode }) {
  const wide = useIsWide();
  const pathname = usePathname();
  const items = useNavItems();
  const insets = useSafeAreaInsets();

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
        <Sidebar items={items} pathname={pathname} />
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    );
  }

  const tabs = items.filter((i) => i.tab);
  const showBar = isTopLevel(pathname, items);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>{children}</View>
      {showBar && (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
          {tabs.map((item) => {
            const active = isActive(pathname, item.href) || (item.href === '/more' && !tabs.some((t) => isActive(pathname, t.href)) && pathname !== '/notifications');
            return (
              <Pressable
                key={item.href}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={item.label}
                onPress={() => router.navigate(item.href as Href)}
                style={styles.tab}>
                <View style={[styles.tabIcon, active && { backgroundColor: colors.brandSoft }]}>
                  <Icon name={active ? item.iconActive : item.icon} size={22} color={active ? colors.brand : colors.muted} />
                  {!!item.badge && <View style={styles.tabDot} />}
                </View>
                <Text variant="caption" color={active ? colors.brand : colors.muted} style={{ fontSize: 11 }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Sidebar({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const info = useSessionInfo();
  const { db } = useStore();
  const insets = useSafeAreaInsets();
  if (!info) return null;
  const unread = db.notifications.filter((n) => n.userId === info.user.id && !n.read).length;
  return (
    <View style={[styles.sidebar, { paddingTop: insets.top + space.xl }]}>
      <View style={{ paddingHorizontal: space.sm }}>
        <Wordmark size={19} />
      </View>
      <ContextSwitcher variant="sidebar" />
      <View style={{ gap: 2 }}>
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Pressable
              key={item.href}
              accessibilityRole="link"
              onPress={() => router.navigate(item.href as Href)}
              style={(state) => [
                styles.navItem,
                (state.pressed || hovered(state)) && { backgroundColor: colors.surfaceAlt },
                active && { backgroundColor: colors.brandSoft },
              ]}>
              <Icon name={active ? item.iconActive : item.icon} size={20} color={active ? colors.brand : colors.muted} />
              <Text variant="bodyStrong" color={active ? colors.brandDark : colors.text} style={{ flex: 1 }}>
                {item.label}
              </Text>
              {!!item.badge && (
                <View style={styles.navBadge}>
                  <Text variant="caption" color={colors.inverse} style={{ fontSize: 11 }}>
                    {item.badge}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      <Pressable
        onPress={() => router.navigate('/notifications')}
        style={(state) => [styles.navItem, (hovered(state) || pathname === '/notifications') && { backgroundColor: colors.surfaceAlt }]}>
        <Icon name="notifications-outline" size={20} color={colors.muted} />
        <Text variant="bodyStrong" color={colors.text} style={{ flex: 1 }}>
          Notifications
        </Text>
        {unread > 0 && (
          <View style={styles.navBadge}>
            <Text variant="caption" color={colors.inverse} style={{ fontSize: 11 }}>
              {unread}
            </Text>
          </View>
        )}
      </Pressable>
      <Pressable onPress={() => router.navigate('/more')} style={styles.userCard}>
        <Avatar name={info.user.name} size={36} />
        <View style={{ flex: 1 }}>
          <Text variant="smallStrong" color={colors.ink} numberOfLines={1}>
            {info.user.name}
          </Text>
          <Text variant="small" color={colors.muted} numberOfLines={1}>
            {roleLabel[info.role]}
          </Text>
        </View>
        <Icon name="chevron-forward" size={16} color={colors.subtle} />
      </Pressable>
    </View>
  );
}

/** "Sunrise Residency · Manager" pill that opens the PG and role switcher (section 5). */
export function ContextSwitcher({ variant = 'pill' }: { variant?: 'pill' | 'sidebar' }) {
  const info = useSessionInfo();
  const { db, switchContext } = useStore();
  const [open, setOpen] = useState(false);
  if (!info) return null;
  const label = info.pgId === 'all' ? 'All PGs' : (db.pgs.find((p) => p.id === info.pgId)?.name ?? '');
  const canSwitch = info.contexts.length > 1;

  return (
    <>
      <Pressable
        disabled={!canSwitch}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Current: ${label}, ${roleLabel[info.role]}. ${canSwitch ? 'Change' : ''}`}
        style={({ pressed }) => [variant === 'sidebar' ? styles.switcherBlock : styles.switcherPill, pressed && { opacity: 0.8 }]}>
        <View style={[styles.switcherIcon, variant === 'pill' && { width: 26, height: 26 }]}>
          <Icon name="business" size={variant === 'pill' ? 14 : 16} color={colors.brand} />
        </View>
        <View style={{ flexShrink: 1, flex: variant === 'sidebar' ? 1 : undefined }}>
          <Text variant="smallStrong" color={colors.ink} numberOfLines={1}>
            {label}
          </Text>
          {variant === 'sidebar' && (
            <Text variant="small" color={colors.muted}>
              {roleLabel[info.role]}
            </Text>
          )}
        </View>
        {variant === 'pill' && (
          <Text variant="small" color={colors.muted}>
            · {roleLabel[info.role]}
          </Text>
        )}
        {canSwitch && <Icon name="chevron-down" size={16} color={colors.muted} />}
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Switch PG or role">
        <Text variant="body" color={colors.muted}>
          What you see depends on the role you choose. As a manager you see only the PGs you manage.
        </Text>
        <View style={{ gap: space.sm }}>
          {info.contexts.map((c) => {
            const active = c.role === info.role && c.pgId === info.pgId;
            const pgName = c.pgId === 'all' ? 'All PGs' : db.pgs.find((p) => p.id === c.pgId)?.name;
            return (
              <Pressable
                key={`${c.role}-${c.pgId}`}
                onPress={() => {
                  switchContext(c.role, c.pgId);
                  setOpen(false);
                  router.replace(c.role === 'tenant' ? '/home' : '/today');
                }}
                style={[styles.contextRow, active && { borderColor: colors.brand, backgroundColor: colors.brandSoft }]}>
                <View style={styles.switcherIcon}>
                  <Icon name={c.pgId === 'all' ? 'albums-outline' : 'business-outline'} size={18} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong" color={colors.ink}>
                    {pgName}
                  </Text>
                  <Text variant="small" color={colors.muted}>
                    {c.pgId === 'all' ? 'Combined view of every PG you own' : db.pgs.find((p) => p.id === c.pgId)?.area}
                  </Text>
                </View>
                <Badge label={roleLabel[c.role]} tone={c.role === 'owner' ? 'brand' : 'info'} dot={false} />
                {active && <Icon name="checkmark-circle" size={22} color={colors.brand} />}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

/** Bell with unread count, for page headers on phones. */
export function NotificationBell() {
  const info = useSessionInfo();
  const { db } = useStore();
  const wide = useIsWide();
  if (!info || wide) return null;
  const unread = db.notifications.filter((n) => n.userId === info.user.id && !n.read).length;
  return <IconButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => router.push('/notifications')} />;
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabIcon: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabDot: {
    position: 'absolute',
    top: 3,
    right: 14,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  sidebar: {
    width: 264,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingHorizontal: space.md,
    paddingBottom: space.lg,
    gap: space.xl,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  navBadge: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switcherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: '100%',
  },
  switcherBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switcherIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
});
