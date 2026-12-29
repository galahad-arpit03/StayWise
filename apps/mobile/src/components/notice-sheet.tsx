import { addDays, formatDate, isValidISODate } from '@staywise/shared';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Field, Icon, Sheet, Text } from '@/components/ui';
import { today } from '@/data/logic';
import { colors, space } from '@/theme';

/** Pick a leaving date and see straight away whether it meets the PG's notice period. */
export function NoticeSheet({
  open,
  onClose,
  onSave,
  noticeDays,
  check,
  title = 'Record notice',
}: {
  open: boolean;
  onClose: () => void;
  onSave: (date: string) => void;
  noticeDays: number;
  check: (date: string) => { days: number; meetsNotice: boolean; required: number };
  title?: string;
}) {
  const suggestions = [noticeDays, noticeDays + 15, 15].filter((v, i, a) => a.indexOf(v) === i).map((d) => addDays(today(), d));
  const [date, setDate] = useState(suggestions[0]);
  const valid = isValidISODate(date) && date > today();
  const result = valid ? check(date) : null;
  return (
    <Sheet
      visible={open}
      onClose={onClose}
      title={title}
      footer={<Button label="Save notice" style={{ flex: 1 }} disabled={!valid} onPress={() => onSave(date)} />}>
      <Text variant="body" color={colors.muted}>
        This PG needs {noticeDays} days’ notice. Pick the last day of the stay.
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {suggestions.map((s) => (
          <Button key={s} label={formatDate(s)} size="sm" variant={s === date ? 'primary' : 'secondary'} onPress={() => setDate(s)} />
        ))}
      </View>
      <Field label="Leaving date" placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} hint="Format: YYYY-MM-DD" />
      {result && (
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <Icon name={result.meetsNotice ? 'checkmark-circle' : 'alert-circle'} size={20} color={result.meetsNotice ? colors.success : colors.warning} />
          <Text variant="body" color={colors.text} style={{ flex: 1 }}>
            {result.meetsNotice
              ? `${result.days} days from today. This meets the ${result.required}-day notice period.`
              : `${result.days} days from today, shorter than the ${result.required}-day notice period. Rent may be charged for the remaining days.`}
          </Text>
        </View>
      )}
    </Sheet>
  );
}
