import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, shadowLg, space, type Tone } from '@/theme';
import { Button, Icon, Text, type IconName } from './primitives';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface Toast {
  id: number;
  message: string;
  tone: Tone;
  icon: IconName;
}

interface FeedbackApi {
  /** Shows a dialog that says exactly what will happen. Resolves true when confirmed. */
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  toast: (message: string, tone?: Tone) => void;
}

const toastIconColors: Partial<Record<Tone, string>> = {
  success: '#86EFAC',
  brand: '#5EEAD4',
  danger: '#FCA5A5',
  warning: '#FCD34D',
  info: '#93C5FD',
};

const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider');
  return ctx;
}

const toastIcons: Partial<Record<Tone, IconName>> = {
  success: 'checkmark-circle',
  danger: 'alert-circle',
  warning: 'warning',
  info: 'information-circle',
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })),
    [],
  );

  const toast = useCallback((message: string, tone: Tone = 'success') => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, message, tone, icon: toastIcons[tone] ?? 'checkmark-circle' }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const close = (v: boolean) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={{ confirm, toast }}>
      {children}

      <View pointerEvents="none" style={[styles.toastWrap, { bottom: insets.bottom + 96 }]}>
        {toasts.map((t) => (
          <View key={t.id} style={[styles.toast, shadowLg]}>
            <Icon name={t.icon} size={20} color={toastIconColors[t.tone] ?? '#86EFAC'} />
            <Text variant="bodyStrong" color={colors.inverse} style={{ flexShrink: 1 }}>
              {t.message}
            </Text>
          </View>
        ))}
      </View>

      {/* Mounted only while open: on the web the newest modal is on top, so this always covers an open sheet. */}
      {dialog && (
        <Modal visible transparent animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent>
          <View style={styles.overlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => close(false)} />
            <View style={[styles.dialog, shadowLg]} accessibilityViewIsModal>
              <View style={[styles.dialogIcon, { backgroundColor: dialog.destructive ? colors.dangerSoft : colors.brandSoft }]}>
                <Icon
                  name={dialog.destructive ? 'warning-outline' : 'help-circle-outline'}
                  size={24}
                  color={dialog.destructive ? colors.danger : colors.brand}
                />
              </View>
              <Text variant="h2" color={colors.ink}>
                {dialog.title}
              </Text>
              <Text variant="body" color={colors.text}>
                {dialog.message}
              </Text>
              <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
                <Button label={dialog.cancelLabel ?? 'Cancel'} variant="secondary" onPress={() => close(false)} style={{ flex: 1 }} />
                <Button
                  label={dialog.confirmLabel}
                  variant={dialog.destructive ? 'danger' : 'primary'}
                  onPress={() => close(true)}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.ink,
    paddingHorizontal: space.lg,
    paddingVertical: 12,
    borderRadius: radius.pill,
    maxWidth: 480,
  },
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: space.xxl,
    gap: space.sm,
  },
  dialogIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
});
