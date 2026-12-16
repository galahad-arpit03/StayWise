import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTENT_MAX_WIDTH, WIDE_BREAKPOINT, colors, radius, shadowLg, space, tones, type Tone } from '@/theme';
import { Card, Icon, IconButton, Text, type IconName } from './primitives';

export function useIsWide() {
  return useWindowDimensions().width >= WIDE_BREAKPOINT;
}

/* ---------- Screen ---------- */

export function Screen({
  children,
  title,
  subtitle,
  back,
  actions,
  footer,
  scroll = true,
  maxWidth = CONTENT_MAX_WIDTH,
  eyebrow,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  eyebrow?: ReactNode;
  back?: boolean | string;
  actions?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  maxWidth?: number;
}) {
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  const pad = wide ? space.xxxl : space.lg;

  const header = title ? (
    <PageHeader title={title} subtitle={subtitle} back={back} actions={actions} eyebrow={eyebrow} />
  ) : null;

  const inner = (
    <View style={{ width: '100%', maxWidth, alignSelf: 'center', gap: space.lg }}>
      {header}
      {children}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: insets.top + (wide ? space.xxl : space.md),
            paddingHorizontal: pad,
            paddingBottom: space.xxxl + (footer ? 0 : insets.bottom),
          }}>
          {inner}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingTop: insets.top + space.md, paddingHorizontal: pad }}>{inner}</View>
      )}
      {footer && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.md), paddingHorizontal: pad }]}>
          <View style={{ width: '100%', maxWidth, alignSelf: 'center', flexDirection: 'row', gap: space.sm }}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  back?: boolean | string;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  const goBack = () => {
    if (typeof back === 'string') router.replace(back as never);
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <View style={{ gap: space.sm }}>
      {back && (
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} style={styles.back}>
          <Icon name="chevron-back" size={20} color={colors.brand} />
          <Text variant="bodyStrong" color={colors.brand}>
            Back
          </Text>
        </Pressable>
      )}
      {eyebrow}
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Text variant="h1" color={colors.ink} accessibilityRole="header" style={{ flex: 1 }}>
            {title}
          </Text>
          {actions && <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>{actions}</View>}
        </View>
        {subtitle && (
          <Text variant="body" color={colors.muted}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}

/* ---------- Section ---------- */

export function Section({
  title,
  action,
  onAction,
  children,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: space.sm }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 }}>
        <Text variant="h3" color={colors.ink}>
          {title}
        </Text>
        {action && (
          <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
            <Text variant="smallStrong" color={colors.brand}>
              {action}
            </Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

/* ---------- List ---------- */

export function List({ children }: { children: ReactNode }) {
  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      {children}
    </Card>
  );
}

export function ListItem({
  title,
  subtitle,
  meta,
  left,
  right,
  onPress,
  icon,
  iconTone = 'neutral',
  chevron = !!onPress,
  last,
}: {
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  icon?: IconName;
  iconTone?: Tone;
  chevron?: boolean;
  last?: boolean;
}) {
  const content = (
    <>
      {left ??
        (icon && (
          <View style={[styles.listIcon, { backgroundColor: tones[iconTone].bg }]}>
            <Icon name={icon} size={19} color={tones[iconTone].fg} />
          </View>
        ))}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" color={colors.ink} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="small" color={colors.muted} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
        {meta}
      </View>
      {right}
      {chevron && <Icon name="chevron-forward" size={18} color={colors.subtle} />}
    </>
  );
  const style = [styles.listItem, !last && styles.listDivider];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [style, pressed && { backgroundColor: colors.surfaceAlt }]}>
      {content}
    </Pressable>
  );
}

/* ---------- Key/value ---------- */

export function KeyValue({ label, value, strong, tone }: { label: string; value: ReactNode; strong?: boolean; tone?: string }) {
  return (
    <View style={styles.kv}>
      <Text variant="body" color={colors.muted}>
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text variant={strong ? 'h3' : 'bodyStrong'} color={tone ?? colors.ink} tabular style={{ textAlign: 'right', flexShrink: 1 }}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

/* ---------- Stat tile ---------- */

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  onPress,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: IconName;
  tone?: Tone;
  onPress?: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ flex: 1, minWidth: 150, gap: space.md }}>
      <View style={[styles.statIcon, { backgroundColor: tones[tone].bg }]}>
        <Icon name={icon} size={18} color={tones[tone].fg} />
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="small" color={colors.muted}>
          {label}
        </Text>
        <Text variant="h1" color={colors.ink} tabular numberOfLines={1}>
          {value}
        </Text>
        {hint && (
          <Text variant="small" color={colors.muted} numberOfLines={1}>
            {hint}
          </Text>
        )}
      </View>
    </Card>
  );
}

/** Wraps children into as many columns as fit; give each child a minWidth. */
export function Grid({ children, gap = space.md }: { children: ReactNode; gap?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}

/* ---------- Empty state ---------- */

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={28} color={colors.brand} />
      </View>
      <Text variant="h3" color={colors.ink} align="center">
        {title}
      </Text>
      {message && (
        <Text variant="body" color={colors.muted} align="center" style={{ maxWidth: 360 }}>
          {message}
        </Text>
      )}
      {action}
    </View>
  );
}

/* ---------- Banner ---------- */

export function Banner({ tone = 'info', icon, title, message, action }: { tone?: Tone; icon: IconName; title: string; message?: string; action?: ReactNode }) {
  const t = tones[tone];
  return (
    <View style={[styles.banner, { backgroundColor: t.bg }]}>
      <Icon name={icon} size={20} color={t.fg} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" color={colors.ink}>
          {title}
        </Text>
        {message && (
          <Text variant="small" color={colors.text}>
            {message}
          </Text>
        )}
      </View>
      {action}
    </View>
  );
}

/* ---------- Sheet ---------- */

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType={wide ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.overlay, wide ? { justifyContent: 'center', alignItems: 'center' } : { justifyContent: 'flex-end' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={wide ? { width: 520, maxWidth: '92%' } : undefined}>
          <View style={[styles.sheet, wide ? styles.sheetWide : { paddingBottom: Math.max(insets.bottom, space.lg) }, shadowLg]}>
            {!wide && <View style={styles.handle} />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl }}>
              <Text variant="h2" color={colors.ink} style={{ flex: 1 }}>
                {title}
              </Text>
              <IconButton icon="close" label="Close" onPress={onClose} size={36} bg={colors.surfaceAlt} />
            </View>
            <ScrollView style={{ maxHeight: 560 }} contentContainerStyle={{ padding: space.xl, gap: space.lg }} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer && <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl }}>{footer}</View>}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingTop: space.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', marginLeft: -4 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    minHeight: 64,
  },
  listDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  listIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.lg, paddingVertical: 6 },
  statIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl, paddingHorizontal: space.lg },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  banner: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.lg, alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space.md,
    gap: space.xs,
  },
  sheetWide: { borderRadius: radius.xl, paddingTop: space.xl, paddingBottom: space.xl },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, alignSelf: 'center', marginBottom: space.sm },
});
