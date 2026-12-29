import { Redirect, Stack, usePathname } from 'expo-router';

import { AppShell } from '@/components/shell';
import { useIsWide } from '@/components/ui';
import { useStore } from '@/data/store';
import { colors } from '@/theme';

const STAFF_ONLY = ['/today', '/beds', '/tenants', '/money', '/move-out', '/pgs', '/staff', '/notices/new'];
const OWNER_ONLY = ['/pgs/new', '/staff'];
const TENANT_ONLY = ['/home', '/pay', '/payments', '/stay', '/complaints/new'];
const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export default function AppLayout() {
  const { session } = useStore();
  const wide = useIsWide();
  const pathname = usePathname();
  if (!session) return <Redirect href="/login" />;
  // The server will refuse these too; the app sends people to their own home instead of showing an error.
  if (session.role === 'tenant' && under(pathname, STAFF_ONLY)) return <Redirect href="/home" />;
  if (session.role !== 'tenant' && under(pathname, TENANT_ONLY)) return <Redirect href="/today" />;
  // Managers may open the details of a PG they run, but not the owner's list of PGs.
  if (session.role !== 'owner' && (pathname === '/pgs' || under(pathname, OWNER_ONLY))) return <Redirect href="/today" />;
  return (
    <AppShell>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          // On wide screens the sidebar stays put, so pages swap without sliding.
          animation: wide ? 'none' : 'default',
        }}
      />
    </AppShell>
  );
}
