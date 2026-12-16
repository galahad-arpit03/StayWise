import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, font, radius, space } from '@/theme';
import { Icon, Text, type IconName } from './primitives';

/* ---------- Text field ---------- */

export interface FieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  prefix?: string;
  icon?: IconName;
  right?: ReactNode;
}

export function Field({ label, hint, error, prefix, icon, right, style, onFocus, onBlur, multiline, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.brand : colors.borderStrong;
  return (
    <View style={{ gap: 6 }}>
      {label && (
        <Text variant="smallStrong" color={colors.ink}>
          {label}
        </Text>
      )}
      <View
        style={[
          styles.field,
          { borderColor, minHeight: multiline ? 96 : 48, alignItems: multiline ? 'flex-start' : 'center' },
          focused && styles.fieldFocused,
        ]}>
        {icon && <Icon name={icon} size={18} color={colors.subtle} />}
        {prefix && (
          <Text variant="bodyStrong" color={colors.muted}>
            {prefix}
          </Text>
        )}
        <TextInput
          placeholderTextColor={colors.subtle}
          {...rest}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline && { paddingTop: 12, textAlignVertical: 'top', minHeight: 90 }, style]}
        />
        {right}
      </View>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="small" color={colors.muted}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* ---------- Segmented control ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, active && styles.segmentActive]}>
            <Text variant="smallStrong" color={active ? colors.ink : colors.muted} numberOfLines={1}>
              {o.label}
            </Text>
            {o.count !== undefined && o.count > 0 && (
              <View style={[styles.count, active && { backgroundColor: colors.brand }]}>
                <Text variant="caption" color={active ? colors.inverse : colors.muted} style={{ fontSize: 10.5 }}>
                  {o.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Filter chips ---------- */

export function Chips<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingRight: space.lg }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}>
            <Text variant="smallStrong" color={active ? colors.inverse : colors.text}>
              {o.label}
              {o.count !== undefined ? `  ${o.count}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/* ---------- Choice cards (radio) ---------- */

export function ChoiceList<T extends string>({
  value,
  options,
  onChange,
  columns = 1,
}: {
  value: T | undefined;
  options: { value: T; label: string; description?: string; icon?: IconName; disabled?: boolean }[];
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            disabled={o.disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: active, disabled: o.disabled }}
            onPress={() => onChange(o.value)}
            style={[
              styles.choice,
              { flexBasis: columns > 1 ? `${100 / columns - 2}%` : '100%', flexGrow: 1, opacity: o.disabled ? 0.45 : 1 },
              active && styles.choiceActive,
            ]}>
            {o.icon && <Icon name={o.icon} size={20} color={active ? colors.brand : colors.muted} />}
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color={colors.ink}>
                {o.label}
              </Text>
              {o.description && (
                <Text variant="small" color={colors.muted}>
                  {o.description}
                </Text>
              )}
            </View>
            <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Toggle ---------- */

export function Toggle({
  value,
  onChange,
  label,
  description,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={colors.ink}>
          {label}
        </Text>
        {description && (
          <Text variant="small" color={colors.muted}>
            {description}
          </Text>
        )}
      </View>
      <View style={[styles.track, value && { backgroundColor: colors.brand }]}>
        <View style={[styles.thumb, value && { transform: [{ translateX: 18 }] }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
  },
  fieldFocused: { backgroundColor: '#FCFFFE' },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 12,
    outlineStyle: 'none',
  } as object,
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  count: {
    minWidth: 18,
    paddingHorizontal: 5,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.brand },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  track: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.borderStrong,
    padding: 3,
  },
  thumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surface },
});
