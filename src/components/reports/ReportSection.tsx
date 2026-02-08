import { memo, ReactNode } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';

interface ReportSectionProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle?: string;
  delay?: number;
  children: ReactNode;
}

const isWeb = Platform.OS === 'web';

export const ReportSection = memo(function ReportSection({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  delay = 0,
  children,
}: ReportSectionProps) {
  return (
    <Animated.View
      style={[styles.section, isWeb && webStyles.section]}
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={22} color={iconColor} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.content}>{children}</View>
    </Animated.View>
  );
});

const webStyles = isWeb
  ? {
      section: {
        boxShadow: WEB_NEUMORPHISM.card?.boxShadow,
      } as const,
    }
  : { section: {} };

const styles = StyleSheet.create({
  section: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...NEUMORPHISM.raised,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  content: {},
});
