import { formatDate } from '@staywise/shared';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Avatar, Badge, Banner, Button, Card, ChoiceList, EmptyState, Field, List, ListItem, Screen, Section, Sheet, Text, useFeedback } from '@/components/ui';
import { useSessionInfo, useStore } from '@/data/store';
import { colors, space } from '@/theme';

export default function Staff() {
  const info = useSessionInfo()!;
  const { db, actions } = useStore();
  const { confirm, toast } = useFeedback();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [pgId, setPgId] = useState<string>('all');

  const ownerPgs = info.user.assignments.find((a) => a.role === 'owner')?.pgIds ?? [];
  const managers = db.users.filter((u) => u.assignments.some((a) => a.role === 'manager' && a.pgIds.some((p) => ownerPgs.includes(p))));
  const invites = db.invites.filter((i) => i.status === 'pending' && i.pgIds.some((p) => ownerPgs.includes(p)));
  const pgName = (id: string) => db.pgs.find((p) => p.id === id)?.name ?? '';

  return (
    <Screen title="Managers and invitations" subtitle="Managers join through a personal invitation, never a shared code." back actions={<Button label="Invite manager" icon="person-add-outline" size="sm" onPress={() => setOpen(true)} />}>
      <Section title="Managers">
        <List>
          {managers.map((u, i) => {
            const pgs = u.assignments.find((a) => a.role === 'manager')!.pgIds.filter((p) => ownerPgs.includes(p));
            return (
              <ListItem
                key={u.id}
                left={<Avatar name={u.name} />}
                title={`${u.name}${u.id === info.user.id ? ' (you)' : ''}`}
                subtitle={pgs.map(pgName).join(', ')}
                meta={
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    <Badge label="Collects rent" tone="success" dot={false} icon="checkmark" />
                    <Badge label="Admits tenants" tone="success" dot={false} icon="checkmark" />
                    <Badge label="No data export" tone="neutral" dot={false} icon="close" />
                  </View>
                }
                last={i === managers.length - 1}
              />
            );
          })}
        </List>
        <Text variant="small" color={colors.muted}>
          Permissions can be changed for each person and each PG. Changes take effect on their next action.
        </Text>
      </Section>

      <Section title="Pending invitations">
        {invites.length ? (
          <List>
            {invites.map((inv, i) => (
              <ListItem
                key={inv.id}
                icon={inv.role === 'manager' ? 'briefcase-outline' : 'person-outline'}
                iconTone={inv.role === 'manager' ? 'violet' : 'info'}
                title={`${inv.name} · ${inv.role === 'manager' ? 'Manager' : 'Tenant'}`}
                subtitle={`${inv.contact} · ${inv.pgIds.map(pgName).join(', ')} · expires ${formatDate(inv.expiresOn)}`}
                right={
                  <Button
                    label="Cancel"
                    size="sm"
                    variant="secondary"
                    onPress={async () => {
                      const ok = await confirm({ title: 'Cancel invitation?', message: `The link sent to ${inv.name} will stop working.`, confirmLabel: 'Cancel invitation', cancelLabel: 'Keep', destructive: true });
                      if (ok) {
                        actions.cancelInvite(inv.id);
                        toast('Invitation cancelled');
                      }
                    }}
                  />
                }
                last={i === invites.length - 1}
              />
            ))}
          </List>
        ) : (
          <Card>
            <EmptyState icon="mail-open-outline" title="No pending invitations" />
          </Card>
        )}
      </Section>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Invite a manager"
        footer={
          <Button
            label="Create invitation"
            style={{ flex: 1 }}
            disabled={name.trim().length < 2 || contact.trim().length < 5}
            onPress={() => {
              const pgIds = pgId === 'all' ? ownerPgs : [pgId];
              actions.inviteManager({ name: name.trim(), contact: contact.trim(), pgIds });
              setOpen(false);
              toast('Invitation created. It works for 3 days.');
              if (/@/.test(contact)) Linking.openURL(`mailto:${contact}?subject=${encodeURIComponent('Join StayWise as manager')}`);
              setName('');
              setContact('');
            }}
          />
        }>
        <Banner tone="info" icon="mail-outline" title="Email is recommended for managers" message="Managers handle money, so they must sign in with the invited email address." />
        <Field label="Name" value={name} onChangeText={setName} placeholder="Full name" />
        <Field label="Email or mobile" value={contact} onChangeText={setContact} autoCapitalize="none" placeholder="name@example.com" />
        <Text variant="smallStrong" color={colors.ink}>
          Which PGs will they manage?
        </Text>
        <ChoiceList
          value={pgId}
          onChange={setPgId}
          options={[{ value: 'all', label: 'All my PGs' }, ...ownerPgs.map((p) => ({ value: p, label: pgName(p) }))]}
        />
        <View style={{ gap: 4 }}>
          <Text variant="small" color={colors.muted}>
            • The link works once and expires in 3 days.
          </Text>
          <Text variant="small" color={colors.muted}>
            • The role and PGs are fixed in the link and cannot be changed by the person accepting.
          </Text>
        </View>
      </Sheet>
      <View style={{ height: space.lg }} />
    </Screen>
  );
}
