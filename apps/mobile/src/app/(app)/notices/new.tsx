import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, ChoiceList, Field, Screen, Text, Toggle, useFeedback } from '@/components/ui';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, space } from '@/theme';

export default function NewNotice() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [target, setTarget] = useState<string>(info.pgIds.length > 1 ? 'all' : info.pgIds[0]);
  const pgIds = target === 'all' ? info.pgIds : [target];
  const tenantsReached = db.stays.filter((s) => pgIds.includes(s.pgId) && (s.status === 'active' || s.status === 'notice')).length;
  const valid = title.trim().length >= 3 && body.trim().length >= 3;

  return (
    <Screen
      title="Post notice"
      back
      maxWidth={640}
      footer={
        <Button
          label={`Post to ${tenantsReached} tenants`}
          icon="send"
          size="lg"
          style={{ flex: 1 }}
          disabled={!valid}
          onPress={() => {
            actions.postNotice({ pgIds, title: title.trim(), body: body.trim(), pinned });
            toast('Notice posted. Tenants have been notified.');
            router.back();
          }}
        />
      }>
      {info.pgIds.length > 1 && (
        <View style={{ gap: space.sm }}>
          <Text variant="smallStrong" color={colors.ink}>
            Who should see it?
          </Text>
          <ChoiceList
            value={target}
            onChange={setTarget}
            options={[
              { value: 'all', label: 'All my PGs', icon: 'albums-outline' },
              ...info.pgs.map((p) => ({ value: p.id, label: p.name, description: p.area, icon: 'business-outline' as const })),
            ]}
          />
        </View>
      )}
      <Card style={{ gap: space.lg }}>
        <Field label="Title" placeholder="e.g. Water supply off on Sunday" value={title} onChangeText={setTitle} maxLength={80} />
        <Field label="Message" multiline placeholder="What do tenants need to know?" value={body} onChangeText={setBody} />
        <Toggle value={pinned} onChange={setPinned} label="Pin to the top" description="Pinned notices stay first until you delete them." />
      </Card>
    </Screen>
  );
}
