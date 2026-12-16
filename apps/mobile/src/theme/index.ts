import { Platform } from 'react-native';

/** StayWise design tokens. Light theme; every status colour is always paired with a word. */
export const colors = {
  brand: '#0F766E',
  brandDark: '#115E59',
  brandSoft: '#E6F4F1',
  brandTint: '#CCEBE5',

  bg: '#F5F7F8',
  surface: '#FFFFFF',
  surfaceAlt: '#F0F3F5',
  border: '#E3E8EC',
  borderStrong: '#CBD3DA',

  ink: '#0B1B2B',
  text: '#1F2D3A',
  muted: '#5F6E7C',
  subtle: '#8A97A3',
  inverse: '#FFFFFF',

  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#C62828',
  dangerSoft: '#FDE8E8',
  info: '#1D4ED8',
  infoSoft: '#E0EAFF',
  violet: '#6D28D9',
  violetSoft: '#EDE7FE',
  neutral: '#475569',
  neutralSoft: '#EEF1F4',

  overlay: 'rgba(11, 27, 43, 0.45)',
} as const;

export type Tone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'violet' | 'neutral';

export const tones: Record<Tone, { fg: string; bg: string }> = {
  brand: { fg: colors.brand, bg: colors.brandSoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
  violet: { fg: colors.violet, bg: colors.violetSoft },
  neutral: { fg: colors.neutral, bg: colors.neutralSoft },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export const type = {
  display: { fontFamily: font.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  h1: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  h2: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.2 },
  h3: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.3 },
} as const;

export type TypeVariant = keyof typeof type;

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(11,27,43,0.04), 0 4px 16px rgba(11,27,43,0.05)' },
  default: {
    shadowColor: '#0B1B2B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
}) as object;

export const shadowLg = Platform.select({
  web: { boxShadow: '0 12px 40px rgba(11,27,43,0.18)' },
  default: {
    shadowColor: '#0B1B2B',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
}) as object;

/** Width at which the layout switches from bottom tabs to a sidebar. */
export const WIDE_BREAKPOINT = 900;
export const CONTENT_MAX_WIDTH = 1080;
