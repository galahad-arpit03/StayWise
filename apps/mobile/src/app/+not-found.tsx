import { router } from 'expo-router';

import { Button, EmptyState, Screen } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen maxWidth={520}>
      <EmptyState
        icon="compass-outline"
        title="This page does not exist"
        message="The link may be old, or the page may have moved."
        action={<Button label="Go to home" onPress={() => router.replace('/')} />}
      />
    </Screen>
  );
}
