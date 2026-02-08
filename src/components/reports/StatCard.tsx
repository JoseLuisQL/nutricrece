import { memo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  value: number | string;
  label: string;
  delay?: number;
  subtitle?: string;
}

const isWeb = Platform.OS === 'web';

export const StatCard = memo(function StatCard({
  icon,
  iconBg,
  iconColor,
  value,
  label,
  delay = 0,
  subtitle,
}: StatCardProps) {
  return (
    <Animated.View
      style={[styles.card, isWeb && webStyles.card]}
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={24} color={iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.label}>{label}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </Animated.View>
  );
});

const webStyles = isWeb
  ? {
      card: {
        boxShadow: WEB_NEUMORPHISM.raisedSoft?.boxShadow,
      } as const,
    }
  : { card: {} };

const styles = StyleSheet.create({
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...NEUMORPHISM.raisedSoft,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  value: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  label: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
