/**
 * NutriCrece Design System - Centralized Theme Tokens
 * Modern Medical / Clean Dashboard Style
 */

import { Platform } from 'react-native';

// ============================================
// COLOR PALETTE
// ============================================

export const colors = {
  // Primary - Medical Teal (Brand Colors)
  primary: {
    50: '#E8F5F0',
    100: '#D4EDE5',
    200: '#B8E0D4',
    300: '#7CC9B8',
    400: '#4FB89F',
    500: '#2B8B7B', // Main primary
    600: '#247A6B',
    700: '#1E6B5E',
    800: '#185A4F',
    900: '#124840',
  },

  // Secondary - Trust Blue
  secondary: {
    50: '#E3F2FD',
    100: '#BBDEFB',
    200: '#90CAF9',
    300: '#64B5F6',
    400: '#42A5F5',
    500: '#2196F3',
    600: '#1E88E5',
    700: '#1976D2',
    800: '#1565C0',
    900: '#0D47A1',
  },

  // Semantic Colors
  success: {
    light: '#D1FAE5',
    main: '#10B981',
    dark: '#059669',
  },
  warning: {
    light: '#FEF3C7',
    main: '#F59E0B',
    dark: '#D97706',
  },
  danger: {
    light: '#FEE2E2',
    main: '#EF4444',
    dark: '#DC2626',
  },
  info: {
    light: '#DBEAFE',
    main: '#3B82F6',
    dark: '#2563EB',
  },

  // Gender Colors
  male: {
    light: '#DBEAFE',
    main: '#3B82F6',
  },
  female: {
    light: '#FCE7F3',
    main: '#EC4899',
  },

  // Neutrals
  gray: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
  },

  // Base
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  // Text
  text: {
    primary: '#1F2937',
    secondary: '#6B7280',
    muted: '#9CA3AF',
    disabled: '#D1D5DB',
    inverse: '#FFFFFF',
  },

  // Backgrounds
  background: {
    primary: '#E8F5F0',
    secondary: '#F8FAF9',
    card: '#FFFFFF',
    elevated: '#FFFFFF',
    overlay: 'rgba(0, 0, 0, 0.5)',
  },

  // Borders
  border: {
    light: '#E5E7EB',
    default: '#D1D5DB',
    dark: '#9CA3AF',
    primary: 'rgba(43, 139, 123, 0.2)',
    focus: '#2B8B7B',
  },
} as const;

// ============================================
// SPACING
// ============================================

export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  32: 128,
} as const;

// ============================================
// BORDER RADIUS
// ============================================

export const radius = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  '4xl': 28,
  full: 9999,
  // Semantic
  button: 25,
  card: 20,
  input: 12,
  badge: 12,
  avatar: 9999,
} as const;

// ============================================
// SHADOWS (Web-optimized)
// ============================================

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  '2xl': {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 32,
    elevation: 16,
  },
  // Colored shadows for primary buttons
  primary: {
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryHover: {
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  // Card hover effect
  cardHover: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
} as const;

// ============================================
// TYPOGRAPHY
// ============================================

export const typography = {
  fontFamily: {
    base: Platform.select({
      web: 'Inter, -apple-system, system-ui, sans-serif',
      default: 'System',
    }),
    heading: Platform.select({
      web: 'Inter, -apple-system, system-ui, sans-serif',
      default: 'System',
    }),
  },
  fontSize: {
    xs: 11,
    sm: 12,
    base: 14,
    md: 15,
    lg: 16,
    xl: 18,
    '2xl': 20,
    '3xl': 24,
    '4xl': 28,
    '5xl': 32,
    '6xl': 40,
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeight: {
    tight: 1.2,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 1.75,
  },
  letterSpacing: {
    tighter: -0.5,
    tight: -0.25,
    normal: 0,
    wide: 0.25,
    wider: 0.5,
  },
} as const;

// ============================================
// TRANSITIONS (Web)
// ============================================

export const transitions = {
  duration: {
    fast: 150,
    normal: 200,
    slow: 300,
    slower: 400,
  },
  easing: {
    linear: 'linear',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    // Custom
    smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
    bounce: 'cubic-bezier(0.68, -0.6, 0.32, 1.6)',
  },
} as const;

// ============================================
// Z-INDEX
// ============================================

export const zIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  modalBackdrop: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
} as const;

// ============================================
// BREAKPOINTS
// ============================================

export const breakpoints = {
  mobile: 768,
  tablet: 1024,
  desktop: 1280,
  wide: 1440,
} as const;

// ============================================
// COMPONENT-SPECIFIC TOKENS
// ============================================

export const components = {
  // Sidebar
  sidebar: {
    width: 260,
    collapsedWidth: 72,
    itemHeight: 48,
    itemPadding: spacing[3],
    itemRadius: radius.lg,
    activeIndicatorWidth: 3,
  },

  // Cards
  card: {
    padding: spacing[6],
    radius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },

  // Buttons
  button: {
    height: {
      sm: 36,
      md: 44,
      lg: 52,
    },
    padding: {
      sm: spacing[3],
      md: spacing[4],
      lg: spacing[6],
    },
    radius: radius.button,
  },

  // Inputs
  input: {
    height: 52,
    padding: spacing[4],
    radius: radius.input,
    borderWidth: 1,
    focusBorderWidth: 2,
  },

  // Avatar
  avatar: {
    sm: 32,
    md: 44,
    lg: 64,
    xl: 80,
  },

  // Header
  header: {
    height: Platform.select({ ios: 60, default: 40 }),
    curveRadius: 32,
  },
} as const;

// ============================================
// WEB-SPECIFIC STYLES
// ============================================

export const webStyles = {
  // Hover transforms
  hoverLift: {
    transform: 'translateY(-2px)',
  },
  hoverScale: {
    transform: 'scale(1.02)',
  },
  // Transitions
  transition: {
    all: `all ${transitions.duration.normal}ms ${transitions.easing.smooth}`,
    colors: `background-color ${transitions.duration.normal}ms ${transitions.easing.smooth}, border-color ${transitions.duration.normal}ms ${transitions.easing.smooth}, color ${transitions.duration.normal}ms ${transitions.easing.smooth}`,
    transform: `transform ${transitions.duration.normal}ms ${transitions.easing.smooth}`,
    shadow: `box-shadow ${transitions.duration.normal}ms ${transitions.easing.smooth}`,
  },
  // Focus ring
  focusRing: {
    outline: 'none',
    boxShadow: `0 0 0 3px ${colors.primary[200]}`,
  },
  // Glassmorphism
  glassmorphism: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
  },
} as const;

// ============================================
// THEME EXPORT
// ============================================

export const theme = {
  colors,
  spacing,
  radius,
  shadows,
  typography,
  transitions,
  zIndex,
  breakpoints,
  components,
  webStyles,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = typeof spacing;

export default theme;
