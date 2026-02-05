import { memo, useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import type { Gender } from '@/types';

// ============================================
// DESIGN TOKENS
// ============================================

export const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  primaryLighter: '#F0FAF7',
  
  white: '#FFFFFF',
  black: '#1A1A1A',
  
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',
  
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  
  border: '#E5E7EB',
  borderLight: 'rgba(43, 139, 123, 0.1)',
  
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  dangerDark: '#DC2626',
  
  success: '#10B981',
  successLight: '#D1FAE5',
  
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  
  male: '#3B82F6',
  maleLight: '#DBEAFE',
  maleDark: '#2563EB',
  
  blue: '#3B82F6',
  blueLight: '#DBEAFE',
  blueDark: '#2563EB',
  
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  infoDark: '#2563EB',
  
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
  purpleDark: '#7C3AED',
  
  female: '#EC4899',
  femaleLight: '#FCE7F3',
  femaleDark: '#DB2777',
  
  pink: '#EC4899',
  pinkLight: '#FCE7F3',
  pinkDark: '#DB2777',
  
  // Neumorphism specific
  neumorphBg: '#E8F5F0',
  neumorphLight: 'rgba(255, 255, 255, 0.9)',
  neumorphDark: 'rgba(0, 0, 0, 0.08)',
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
} as const;

// Neumorphism shadow patterns
export const NEUMORPHISM = {
  raised: {
    shadowColor: '#000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  raisedSoft: {
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  pressed: {
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
} as const;

// Web-specific neumorphism styles
export const WEB_NEUMORPHISM = Platform.OS === 'web' ? {
  raised: {
    boxShadow: '6px 6px 12px rgba(0,0,0,0.08), -6px -6px 12px rgba(255,255,255,0.9)',
  },
  raisedSoft: {
    boxShadow: '4px 4px 8px rgba(0,0,0,0.06), -4px -4px 8px rgba(255,255,255,0.8)',
  },
  pressed: {
    boxShadow: '2px 2px 4px rgba(0,0,0,0.05), -2px -2px 4px rgba(255,255,255,0.7)',
  },
  inset: {
    boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)',
  },
  card: {
    boxShadow: '8px 8px 16px rgba(0,0,0,0.08), -8px -8px 16px rgba(255,255,255,0.95)',
  },
} : {};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
  button: 28,
  card: 24,
  input: 12,
  avatar: 9999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

// ============================================
// WEB STYLES
// ============================================

export const WEB_TRANSITIONS = Platform.OS === 'web' ? {
  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  cursor: 'pointer',
} : {};

export const WEB_HOVER_LIFT = Platform.OS === 'web' ? {
  transform: 'translateY(-2px)',
} : {};

// ============================================
// UTILITY FUNCTIONS
// ============================================

export function calculateAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function formatBirthDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  return `${day} de ${months[month - 1]} de ${year}`;
}

export function getGenderColors(gender: Gender) {
  const isMale = gender === 'male';
  return {
    main: isMale ? COLORS.male : COLORS.female,
    light: isMale ? COLORS.maleLight : COLORS.femaleLight,
    dark: isMale ? COLORS.maleDark : COLORS.femaleDark,
    label: isMale ? 'Niño' : 'Niña',
    labelFull: isMale ? 'Masculino' : 'Femenino',
    icon: isMale ? 'male' : 'female' as 'male' | 'female',
  };
}

// ============================================
// SHARED COMPONENTS
// ============================================

// Child Avatar with neumorphic shadow
interface ChildAvatarProps {
  gender: Gender;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

const AVATAR_SIZES = {
  sm: { outer: 44, inner: 32, icon: 16 },
  md: { outer: 64, inner: 48, icon: 24 },
  lg: { outer: 80, inner: 56, icon: 32 },
  xl: { outer: 100, inner: 72, icon: 40 },
};

export const ChildAvatar = memo(function ChildAvatar({ 
  gender, 
  size = 'md',
  style 
}: ChildAvatarProps) {
  const { main, light, icon } = getGenderColors(gender);
  const dimensions = AVATAR_SIZES[size];
  
  const isWeb = Platform.OS === 'web';
  const webStyles = isWeb ? {
    boxShadow: '4px 4px 8px rgba(0,0,0,0.1), -4px -4px 8px rgba(255,255,255,0.9)',
  } : {};
  
  return (
    <View style={[
      styles.avatarOuter,
      { 
        width: dimensions.outer, 
        height: dimensions.outer, 
        borderRadius: dimensions.outer / 2,
        backgroundColor: light,
      },
      NEUMORPHISM.raisedSoft,
      style,
    ]}>
      <View style={[
        styles.avatarInner,
        { 
          width: dimensions.inner, 
          height: dimensions.inner, 
          borderRadius: dimensions.inner / 2,
          backgroundColor: main,
        },
        isWeb && webStyles,
      ]}>
        <Ionicons name={icon} size={dimensions.icon} color={COLORS.white} />
      </View>
    </View>
  );
});

// Back Button
interface BackButtonProps {
  label?: string;
  onPress: () => void;
  variant?: 'light' | 'dark';
  style?: ViewStyle;
}

export const BackButton = memo(function BackButton({ 
  label = 'Volver', 
  onPress,
  variant = 'dark',
  style,
}: BackButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  const textColor = variant === 'light' ? COLORS.white : COLORS.textSecondary;
  const hoverColor = variant === 'light' ? 'rgba(255,255,255,0.8)' : COLORS.primary;
  
  return (
    <Pressable 
      style={[styles.backButton, style]}
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={`Volver: ${label}`}
    >
      <Ionicons 
        name="arrow-back" 
        size={20} 
        color={isHovered ? hoverColor : textColor} 
      />
      <Text style={[
        styles.backButtonText,
        { color: isHovered ? hoverColor : textColor }
      ]}>
        {label}
      </Text>
    </Pressable>
  );
});

// Page Title
interface PageTitleProps {
  title: string;
  subtitle?: string;
  delay?: number;
}

export const PageTitle = memo(function PageTitle({ 
  title, 
  subtitle,
  delay = 0,
}: PageTitleProps) {
  return (
    <Animated.View 
      style={styles.pageTitleContainer}
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <Text style={styles.pageTitle}>{title}</Text>
      {subtitle && (
        <Text style={styles.pageSubtitle}>{subtitle}</Text>
      )}
    </Animated.View>
  );
});

// Action Button with neumorphic effect
interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export const ActionButton = memo(function ActionButton({
  label,
  onPress,
  icon,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
  style,
}: PrimaryButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  
  const isWeb = Platform.OS === 'web';
  
  const getButtonStyles = (): ViewStyle => {
    const base: ViewStyle = {
      ...styles.actionButton,
      ...(size === 'sm' && styles.actionButtonSm),
      ...(size === 'lg' && styles.actionButtonLg),
    };
    
    switch (variant) {
      case 'secondary':
        return {
          ...base,
          backgroundColor: COLORS.white,
          borderWidth: 2,
          borderColor: COLORS.primary,
        };
      case 'danger':
        return {
          ...base,
          backgroundColor: COLORS.dangerLight,
        };
      case 'outline':
        return {
          ...base,
          backgroundColor: COLORS.neumorphBg,
          borderWidth: 0,
        };
      default:
        return {
          ...base,
          backgroundColor: isHovered ? COLORS.primaryDark : COLORS.primary,
        };
    }
  };
  
  const getTextColor = () => {
    switch (variant) {
      case 'secondary':
        return COLORS.primary;
      case 'danger':
        return COLORS.danger;
      case 'outline':
        return COLORS.textSecondary;
      default:
        return COLORS.white;
    }
  };

  const getWebShadow = () => {
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.raisedSoft;
    return WEB_NEUMORPHISM.raised;
  };
  
  return (
    <Pressable
      style={[
        getButtonStyles(),
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && NEUMORPHISM.pressed,
        disabled && styles.actionButtonDisabled,
        isWeb && getWebShadow(),
        style,
      ]}
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {loading ? (
        <Text style={[styles.actionButtonText, { color: getTextColor() }]}>
          Cargando...
        </Text>
      ) : (
        <>
          {icon && (
            <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={getTextColor()} />
          )}
          <Text style={[
            styles.actionButtonText,
            size === 'sm' && styles.actionButtonTextSm,
            { color: getTextColor() }
          ]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
});

// Info Card with neumorphic style
interface InfoCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  delay?: number;
}

export const InfoCard = memo(function InfoCard({
  icon,
  label,
  value,
  delay = 0,
}: InfoCardProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <Animated.View 
      style={[
        styles.infoCard,
        NEUMORPHISM.raisedSoft,
        isWeb && WEB_NEUMORPHISM.raisedSoft,
      ]}
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <View style={styles.infoCardIcon}>
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>
      <Text style={styles.infoCardLabel}>{label}</Text>
      <Text style={styles.infoCardValue}>{value}</Text>
    </Animated.View>
  );
});

// Section Divider
export const SectionDivider = memo(function SectionDivider() {
  return <View style={styles.divider} />;
});

// Empty State with neumorphic container
interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState = memo(function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <Animated.View 
      style={[
        styles.emptyState,
        isWeb && WEB_NEUMORPHISM.raisedSoft,
      ]} 
      entering={FadeIn.duration(400)}
    >
      <View style={[styles.emptyStateIconContainer, NEUMORPHISM.raisedSoft]}>
        <View style={styles.emptyStateIconCircle}>
          <Ionicons name={icon} size={40} color={COLORS.primary} />
        </View>
      </View>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      <Text style={styles.emptyStateSubtitle}>{subtitle}</Text>
      {actionLabel && onAction && (
        <ActionButton 
          label={actionLabel} 
          onPress={onAction} 
          icon="add"
          style={{ marginTop: SPACING.lg }}
        />
      )}
    </Animated.View>
  );
});

// Info Tip with soft neumorphic background
interface InfoTipProps {
  text: string;
  style?: ViewStyle;
}

export const InfoTip = memo(function InfoTip({ text, style }: InfoTipProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <View style={[
      styles.infoTip, 
      isWeb && { boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.04), inset -2px -2px 4px rgba(255,255,255,0.6)' },
      style
    ]}>
      <Ionicons name="information-circle" size={18} color={COLORS.primary} />
      <Text style={styles.infoTipText}>{text}</Text>
    </View>
  );
});

// Web Date Picker with neumorphic inset style
interface WebDatePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  error?: boolean;
  disabled?: boolean;
}

function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

function isValidDate(day: number, month: number, year: number): boolean {
  if (month < 1 || month > 12) return false;
  if (year < 1900 || year > 2099) return false;
  const daysInMonth = getDaysInMonth(month, year);
  if (day < 1 || day > daysInMonth) return false;
  return true;
}

export const WebDatePicker = memo(function WebDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  error = false,
  disabled = false,
}: WebDatePickerProps) {
  const [day, setDay] = useState(value ? String(value.getDate()).padStart(2, '0') : '');
  const [month, setMonth] = useState(value ? String(value.getMonth() + 1).padStart(2, '0') : '');
  const [year, setYear] = useState(value ? String(value.getFullYear()) : '');
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  useEffect(() => {
    if (value) {
      setDay(String(value.getDate()).padStart(2, '0'));
      setMonth(String(value.getMonth() + 1).padStart(2, '0'));
      setYear(String(value.getFullYear()));
    }
  }, [value]);

  useEffect(() => {
    if (day.length === 2 && month.length === 2 && year.length === 4) {
      const d = parseInt(day, 10);
      const m = parseInt(month, 10);
      const y = parseInt(year, 10);
      
      if (isValidDate(d, m, y)) {
        const newDate = new Date(y, m - 1, d, 12, 0, 0);
        
        if (minDate && newDate < minDate) return;
        if (maxDate && newDate > maxDate) return;
        
        if (!value || 
            value.getDate() !== d || 
            value.getMonth() !== m - 1 || 
            value.getFullYear() !== y) {
          onChange(newDate);
        }
      }
    }
  }, [day, month, year, onChange, value, minDate, maxDate]);

  const handleDayChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 2);
    setDay(cleaned);
    if (cleaned.length === 2) {
      monthRef.current?.focus();
    }
  };

  const handleMonthChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 2);
    setMonth(cleaned);
    if (cleaned.length === 2) {
      yearRef.current?.focus();
    }
  };

  const handleYearChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 4);
    setYear(cleaned);
  };

  const hasValidationError = () => {
    if (day.length === 2 && month.length === 2 && year.length === 4) {
      const d = parseInt(day, 10);
      const m = parseInt(month, 10);
      const y = parseInt(year, 10);
      return !isValidDate(d, m, y);
    }
    return false;
  };

  const showError = error || hasValidationError();

  if (Platform.OS !== 'web') {
    return null;
  }

  const getWebShadow = () => {
    if (isFocused) {
      return { boxShadow: `inset 3px 3px 6px rgba(0,0,0,0.08), inset -3px -3px 6px rgba(255,255,255,0.9), 0 0 0 3px ${COLORS.primaryLight}` };
    }
    return { boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)' };
  };

  return (
    <View
      style={[
        styles.dateInputContainer,
        isFocused && styles.dateInputFocused,
        isHovered && !isFocused && styles.dateInputHover,
        showError && styles.dateInputError,
        disabled && styles.dateInputDisabled,
        getWebShadow(),
      ]}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      <Ionicons 
        name="calendar-outline" 
        size={20} 
        color={isFocused ? COLORS.primary : COLORS.gray400} 
        style={{ marginRight: SPACING.md }}
      />
      
      <View style={styles.dateFieldsContainer}>
        <TextInput
          style={styles.dateField}
          value={day}
          onChangeText={handleDayChange}
          placeholder="DD"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="number-pad"
          maxLength={2}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          selectTextOnFocus
        />
        <Text style={styles.dateSeparator}>/</Text>
        <TextInput
          ref={monthRef}
          style={styles.dateField}
          value={month}
          onChangeText={handleMonthChange}
          placeholder="MM"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="number-pad"
          maxLength={2}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          selectTextOnFocus
        />
        <Text style={styles.dateSeparator}>/</Text>
        <TextInput
          ref={yearRef}
          style={[styles.dateField, styles.dateFieldYear]}
          value={year}
          onChangeText={handleYearChange}
          placeholder="AAAA"
          placeholderTextColor={COLORS.textMuted}
          keyboardType="number-pad"
          maxLength={4}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          selectTextOnFocus
        />
      </View>
    </View>
  );
});

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  // Avatar
  avatarOuter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Back Button
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: SPACING.sm,
    alignSelf: 'flex-start',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Page Title
  pageTitleContainer: {
    marginBottom: SPACING.xxl,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  pageSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  
  // Action Button
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: SPACING.xxl,
    borderRadius: RADIUS.button,
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    ...(Platform.OS === 'web' ? { 
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  actionButtonSm: {
    paddingVertical: 10,
    paddingHorizontal: SPACING.lg,
  },
  actionButtonLg: {
    paddingVertical: 16,
    paddingHorizontal: SPACING.xxxl,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionButtonTextSm: {
    fontSize: 14,
  },
  
  // Info Card
  infoCard: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  infoCardLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  infoCardValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  
  // Divider
  divider: {
    height: 1,
    backgroundColor: COLORS.gray200,
    marginVertical: SPACING.xxl,
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxxl,
    paddingHorizontal: SPACING.xxl,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
  },
  emptyStateIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  emptyStateIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  
  // Info Tip
  infoTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  infoTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  
  // Date Input
  dateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: RADIUS.input,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    minHeight: 52,
    ...(Platform.OS === 'web' ? { 
      transition: 'all 200ms ease-out',
    } : {}),
  },
  dateInputFocused: {
    borderColor: COLORS.primary,
  },
  dateInputHover: {
    borderColor: COLORS.gray400,
  },
  dateInputError: {
    borderColor: COLORS.danger,
  },
  dateInputDisabled: {
    opacity: 0.6,
  },
  dateFieldsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateField: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.textPrimary,
    textAlign: 'center',
    width: 32,
    paddingVertical: 0,
    paddingHorizontal: 4,
    ...(Platform.OS === 'web' ? {
      fontFamily: 'monospace',
      outline: 'none',
      border: 'none',
      backgroundColor: 'transparent',
    } : {}),
  },
  dateFieldYear: {
    width: 48,
  },
  dateSeparator: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.gray400,
    marginHorizontal: 2,
  },
});
