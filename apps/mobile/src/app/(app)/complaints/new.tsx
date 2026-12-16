import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, EmptyState, Field, Icon, Screen, Text, useFeedback } from '@/components/ui';
import { tenantStay } from '@/data/selectors';
import { useSessionInfo, useStore } from '@/data/store';
import type { ComplaintCategory } from '@/data/types';
import { complaintCategoryMeta } from '@/lib/labels';
import { colors, radius, space } from '@/theme';

export default function NewComplaint() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { toast } = useFeedback();
  const [category, setCategory] = useState<ComplaintCategory>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const stay = info.tenantId ? tenantStay(db, info.tenantId) : undefined;

  if (!stay || stay.status === 'closed') {
    return (
      <Screen title="New request" back>
        <Card>
          <EmptyState icon="construct-outline" title="Only current tenants can raise requests" />
        </Card>
      </Screen>
    );
  }

  const valid = category && title.trim().length >= 4;

  return (
    <Screen
      title="New request"
      subtitle="The manager is told straight away."
      back
      maxWidth={640}
      footer={
        <Button
          label="Send request"
          icon="send"
          size="lg"
          style={{ flex: 1 }}
          disabled={!valid}
          onPress={() => {
            const id = actions.addComplaint({ stayId: stay.id, category: category!, title: title.trim(), description: description.trim() || title.trim() });
            toast('Request sent to the manager');
            router.replace(`/complaints/${id}`);
          }}
        />
      }>
      <Text variant="h3" color={colors.ink}>
        What is it about?
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(complaintCategoryMeta) as ComplaintCategory[]).map((k) => {
          const active = category === k;
          return (
            <Pressable
              key={k}
              onPress={() => setCategory(k)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={{
                flexBasis: '30%',
                flexGrow: 1,
                minWidth: 96,
                alignItems: 'center',
                gap: 6,
                paddingVertical: space.lg,
                borderRadius: radius.lg,
                borderWidth: 1.5,
                borderColor: active ? colors.brand : colors.border,
                backgroundColor: active ? colors.brandSoft : colors.surface,
              }}>
              <Icon name={complaintCategoryMeta[k].icon} size={24} color={active ? colors.brand : colors.muted} />
              <Text variant="smallStrong" color={active ? colors.brandDark : colors.text}>
                {complaintCategoryMeta[k].label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Card style={{ gap: space.lg }}>
        <Field label="Short title" placeholder="e.g. Bathroom tap leaking" value={title} onChangeText={setTitle} maxLength={80} />
        <Field label="Details (optional)" multiline placeholder="When did it start? Anything the manager should know?" value={description} onChangeText={setDescription} />
      </Card>
    </Screen>
  );
}
