import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { DEMO } from '@/data/seed';
import { useStore } from '@/data/store';

/** Sends people to the right home screen. `/?as=owner|manager|tenant` opens a sample account directly. */
export default function Index() {
  const { session, login } = useStore();
  const { as } = useLocalSearchParams<{ as?: keyof typeof DEMO }>();
  const demoUser = as && DEMO[as];

  useEffect(() => {
    if (demoUser && session?.userId !== demoUser) login(demoUser);
  }, [demoUser, session?.userId, login]);

  if (demoUser && session?.userId !== demoUser) return null;
  if (!session) return <Redirect href="/login" />;
  return <Redirect href={session.role === 'tenant' ? '/home' : '/today'} />;
}
