import { createFont, createTamagui, createTokens, isWeb } from 'tamagui';
import { shorthands } from '@tamagui/shorthands';
import { createAnimations } from '@tamagui/animations-react-native';

// Font configuration
const bodyFont = createFont({
  family: isWeb ? 'Inter, -apple-system, system-ui, sans-serif' : 'System',
  size: {
    1: 12,
    2: 14,
    3: 16,
    4: 18,
    5: 20,
    6: 24,
    7: 28,
    8: 32,
    9: 40,
    10: 48,
  },
  lineHeight: {
    1: 16,
    2: 20,
    3: 24,
    4: 26,
    5: 28,
    6: 32,
    7: 36,
    8: 40,
    9: 48,
    10: 56,
  },
  weight: {
    1: '400',
    2: '500',
    3: '600',
    4: '700',
  },
  letterSpacing: {
    1: 0,
    2: -0.5,
    3: -1,
  },
});

const headingFont = createFont({
  family: isWeb ? 'Inter, -apple-system, system-ui, sans-serif' : 'System',
  size: {
    1: 16,
    2: 18,
    3: 20,
    4: 24,
    5: 28,
    6: 32,
    7: 40,
    8: 48,
    9: 56,
    10: 64,
  },
  lineHeight: {
    1: 22,
    2: 26,
    3: 28,
    4: 32,
    5: 36,
    6: 40,
    7: 48,
    8: 56,
    9: 64,
    10: 72,
  },
  weight: {
    1: '500',
    2: '600',
    3: '700',
    4: '800',
  },
  letterSpacing: {
    1: -0.5,
    2: -1,
    3: -1.5,
  },
});

// Size tokens (used for width, height, etc.)
const size = {
  0: 0,
  0.25: 2,
  0.5: 4,
  0.75: 6,
  1: 8,
  1.5: 12,
  2: 16,
  2.5: 20,
  3: 24,
  3.5: 28,
  4: 32,
  4.5: 36,
  5: 40,
  6: 48,
  7: 56,
  8: 64,
  9: 72,
  10: 80,
  11: 96,
  12: 112,
  13: 128,
  14: 144,
  15: 160,
  16: 192,
  17: 224,
  18: 256,
  19: 288,
  20: 320,
  true: 44, // default touch target
};

// Space tokens (used for padding, margin, gap)
const space = {
  0: 0,
  0.25: 2,
  0.5: 4,
  0.75: 6,
  1: 8,
  1.5: 12,
  2: 16,
  2.5: 20,
  3: 24,
  3.5: 28,
  4: 32,
  4.5: 36,
  5: 40,
  6: 48,
  7: 56,
  8: 64,
  9: 72,
  10: 80,
  true: 16, // default space
  '-0.25': -2,
  '-0.5': -4,
  '-0.75': -6,
  '-1': -8,
  '-1.5': -12,
  '-2': -16,
  '-2.5': -20,
  '-3': -24,
  '-3.5': -28,
  '-4': -32,
};

// Radius tokens
const radius = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 40,
  10: 48,
  true: 8, // default radius
};

// Z-index tokens
const zIndex = {
  0: 0,
  1: 100,
  2: 200,
  3: 300,
  4: 400,
  5: 500,
};

// Color palette for NutriCrece app
const color = {
  // Primary - Health/Medical Green
  primary50: '#E8F5E9',
  primary100: '#C8E6C9',
  primary200: '#A5D6A7',
  primary300: '#81C784',
  primary400: '#66BB6A',
  primary500: '#4CAF50',
  primary600: '#43A047',
  primary700: '#388E3C',
  primary800: '#2E7D32',
  primary900: '#1B5E20',

  // Secondary - Blue for trust/medical
  secondary50: '#E3F2FD',
  secondary100: '#BBDEFB',
  secondary200: '#90CAF9',
  secondary300: '#64B5F6',
  secondary400: '#42A5F5',
  secondary500: '#2196F3',
  secondary600: '#1E88E5',
  secondary700: '#1976D2',
  secondary800: '#1565C0',
  secondary900: '#0D47A1',

  // Success - Green
  success50: '#E8F5E9',
  success100: '#C8E6C9',
  success200: '#A5D6A7',
  success300: '#81C784',
  success400: '#66BB6A',
  success500: '#4CAF50',
  success600: '#43A047',
  success700: '#388E3C',
  success800: '#2E7D32',
  success900: '#1B5E20',

  // Warning - Amber/Orange
  warning50: '#FFF8E1',
  warning100: '#FFECB3',
  warning200: '#FFE082',
  warning300: '#FFD54F',
  warning400: '#FFCA28',
  warning500: '#FFC107',
  warning600: '#FFB300',
  warning700: '#FFA000',
  warning800: '#FF8F00',
  warning900: '#FF6F00',

  // Danger/Error - Red
  danger50: '#FFEBEE',
  danger100: '#FFCDD2',
  danger200: '#EF9A9A',
  danger300: '#E57373',
  danger400: '#EF5350',
  danger500: '#F44336',
  danger600: '#E53935',
  danger700: '#D32F2F',
  danger800: '#C62828',
  danger900: '#B71C1C',

  // Info - Light Blue
  info50: '#E1F5FE',
  info100: '#B3E5FC',
  info200: '#81D4FA',
  info300: '#4FC3F7',
  info400: '#29B6F6',
  info500: '#03A9F4',
  info600: '#039BE5',
  info700: '#0288D1',
  info800: '#0277BD',
  info900: '#01579B',

  // Neutrals - Gray scale
  gray50: '#FAFAFA',
  gray100: '#F5F5F5',
  gray200: '#EEEEEE',
  gray300: '#E0E0E0',
  gray400: '#BDBDBD',
  gray500: '#9E9E9E',
  gray600: '#757575',
  gray700: '#616161',
  gray800: '#424242',
  gray900: '#212121',

  // Pure colors
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  // Risk level colors for evaluations
  riskVeryLow: '#4CAF50', // Green
  riskLow: '#8BC34A', // Light Green
  riskMedium: '#FFC107', // Amber
  riskHigh: '#F44336', // Red

  // NutriCrece Brand Colors
  brandTeal: '#2B8B7B',
  brandTealHover: '#247A6B',
  brandTealPress: '#1D695C',
  brandBackground: '#E8F5F0',
  brandBackgroundGradient: '#D4EDE5',
};

// Create tokens
export const tokens = createTokens({
  size,
  space,
  radius,
  zIndex,
  color,
});

// Animations configuration
const animations = createAnimations({
  fast: {
    type: 'spring',
    damping: 20,
    mass: 1.2,
    stiffness: 250,
  },
  medium: {
    type: 'spring',
    damping: 15,
    mass: 1,
    stiffness: 150,
  },
  slow: {
    type: 'spring',
    damping: 20,
    mass: 1.2,
    stiffness: 100,
  },
  bouncy: {
    type: 'spring',
    damping: 10,
    mass: 0.9,
    stiffness: 100,
  },
  lazy: {
    type: 'spring',
    damping: 20,
    stiffness: 60,
  },
});

// Light theme
const lightTheme = {
  // Background colors
  background: color.white,
  backgroundHover: color.gray100,
  backgroundPress: color.gray200,
  backgroundFocus: color.gray100,
  backgroundStrong: color.gray100,
  backgroundTransparent: 'transparent',

  // Foreground/text colors
  color: color.gray900,
  colorHover: color.gray800,
  colorPress: color.gray700,
  colorFocus: color.gray800,
  colorTransparent: 'transparent',

  // Border colors
  borderColor: color.gray300,
  borderColorHover: color.gray400,
  borderColorPress: color.gray500,
  borderColorFocus: color.primary500,

  // Shadow colors
  shadowColor: color.gray900,
  shadowColorHover: color.gray800,

  // Placeholder color
  placeholderColor: color.gray500,

  // Primary semantic colors
  primary: color.primary500,
  primaryHover: color.primary600,
  primaryPress: color.primary700,
  primaryFocus: color.primary500,

  // Secondary semantic colors
  secondary: color.secondary500,
  secondaryHover: color.secondary600,
  secondaryPress: color.secondary700,
  secondaryFocus: color.secondary500,

  // Status colors
  success: color.success500,
  successBackground: color.success50,
  warning: color.warning500,
  warningBackground: color.warning50,
  danger: color.danger500,
  dangerBackground: color.danger50,
  info: color.info500,
  infoBackground: color.info50,

  // Risk level colors
  riskVeryLow: color.riskVeryLow,
  riskLow: color.riskLow,
  riskMedium: color.riskMedium,
  riskHigh: color.riskHigh,

  // Text hierarchy
  textPrimary: color.gray900,
  textSecondary: color.gray600,
  textMuted: color.gray500,
  textDisabled: color.gray400,

  // Card/Surface colors
  card: color.white,
  cardHover: color.gray50,
  surface: color.gray50,
  surfaceHover: color.gray100,

  // Brand colors
  brandTeal: color.brandTeal,
  brandTealHover: color.brandTealHover,
  brandTealPress: color.brandTealPress,
  brandBackground: color.brandBackground,
  brandBackgroundGradient: color.brandBackgroundGradient,
};

// Create Tamagui configuration
const config = createTamagui({
  defaultFont: 'body',
  shouldAddPrefersColorThemes: false,
  themeClassNameOnRoot: false,

  animations,

  fonts: {
    body: bodyFont,
    heading: headingFont,
  },

  tokens,

  themes: {
    light: lightTheme,
  },

  media: {
    xs: { maxWidth: 660 },
    sm: { maxWidth: 800 },
    md: { maxWidth: 1020 },
    lg: { maxWidth: 1280 },
    xl: { maxWidth: 1420 },
    gtXs: { minWidth: 661 },
    gtSm: { minWidth: 801 },
    gtMd: { minWidth: 1021 },
    gtLg: { minWidth: 1281 },
    short: { maxHeight: 820 },
    hoverNone: { hover: 'none' },
    pointerCoarse: { pointer: 'coarse' },
  },

  shorthands,
});

// TypeScript: Extend module for type safety
type AppConfig = typeof config;

declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface TamaguiCustomConfig extends AppConfig {}
}

export default config;
