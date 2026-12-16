import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  View,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, font, radius, shadow, space, tones, type, type Tone, type TypeVariant } from '@/theme';

/* ---------- Text ---------- */

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  tabular?: boolean;
}

export function Text({ variant = 'body', color = colors.text, align, tabular, style, ...rest }: TextProps) {
  return (
    <RNText
      {...rest}
      style={[
        type[variant],
        { color, textAlign: align },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}

/* ---------- Icon ---------- */

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

/* ---------- Button ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: 'md' | 'lg' | 'sm';
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}

const buttonColors: Record<ButtonVariant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: colors.brand, fg: colors.inverse, pressed: colors.brandDark },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.borderStrong, pressed: colors.surfaceAlt },
  ghost: { bg: 'transparent', fg: colors.brand, pressed: colors.brandSoft },
  soft: { bg: colors.brandSoft, fg: colors.brandDark, pressed: colors.brandTint },
  danger: { bg: colors.danger, fg: colors.inverse, pressed: '#A61F1F' },
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading,
  full,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const c = buttonColors[variant];
  const height = size === 'lg' ? 54 : size === 'sm' ? 36 : 46;
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        {
          height,
          paddingHorizontal: size === 'sm' ? space.md : space.xl,
          backgroundColor: pressed ? c.pressed : c.bg,
          borderColor: c.border ?? 'transparent',
          opacity: isDisabled ? 0.5 : 1,
        },
        full && { alignSelf: 'stretch' },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={size === 'sm' ? 16 : 19} color={c.fg} />}
          <Text variant={size === 'sm' ? 'smallStrong' : 'bodyStrong'} color={c.fg} numberOfLines={1}>
            {label}
          </Text>
          {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 19} color={c.fg} />}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color = colors.text,
  bg = colors.surface,
  size = 40,
  badge,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  color?: string;
  bg?: string;
  size?: number;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, backgroundColor: pressed ? colors.surfaceAlt : bg },
      ]}>
      <Icon name={icon} size={size * 0.5} color={color} />
      {!!badge && (
        <View style={styles.iconBadge}>
          <Text variant="caption" color={colors.inverse} style={{ fontSize: 10, lineHeight: 13 }}>
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/* ---------- Card ---------- */

export function Card({
  children,
  style,
  onPress,
  padded = true,
  flat,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
  flat?: boolean;
}) {
  const base = [styles.card, !flat && shadow, padded && { padding: space.lg }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { backgroundColor: colors.surfaceAlt }]}>
      {children}
    </Pressable>
  );
}

/* ---------- Badge ---------- */

export function Badge({ label, tone = 'neutral', icon, dot = true }: { label: string; tone?: Tone; icon?: IconName; dot?: boolean }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon ? <Icon name={icon} size={12} color={t.fg} /> : dot ? <View style={[styles.dot, { backgroundColor: t.fg }]} /> : null}
      <Text variant="caption" color={t.fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/* ---------- Avatar ---------- */

const avatarPalette = ['#0F766E', '#1D4ED8', '#7C3AED', '#B45309', '#BE185D', '#0E7490', '#4D7C0F'];

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = avatarPalette[hash % avatarPalette.length];
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg + '1F' }]}>
      <Text style={{ fontFamily: font.semibold, fontSize: size * 0.38, lineHeight: size * 0.5 }} color={bg}>
        {initials(name)}
      </Text>
    </View>
  );
}

/* ---------- Layout helpers ---------- */

export function Row({
  children,
  gap = space.sm,
  align = 'center',
  justify,
  wrap,
  style,
}: {
  children: ReactNode;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: align, justifyContent: justify, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>
      {children}
    </View>
  );
}

export function Stack({ children, gap = space.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: inset }} />;
}

export function Progress({ value, tone = 'brand', height = 8 }: { value: number; tone?: Tone; height?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: height, backgroundColor: tones[tone].fg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  avatar: { alignItems: 'center', justifyContent: 'center' },
});
