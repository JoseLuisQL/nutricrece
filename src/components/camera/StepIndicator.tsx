import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  stepsBg: '#CCFBF1',
  black: '#1A1A1A',
  gray: '#6B7280',
};

interface Step {
  number: number;
  title: string;
  subtitle: string;
  completed?: boolean;
}

interface StepIndicatorProps {
  steps: Step[];
}

const stepConfig = [
  { icon: 'sunny' as const, color: '#F59E0B', bgColor: '#FEF3C7' },
  { icon: 'phone-portrait' as const, color: '#3B82F6', bgColor: '#DBEAFE' },
  { icon: 'checkmark-circle' as const, color: '#10B981', bgColor: '#D1FAE5' },
];

const StepItem = memo(function StepItem({ 
  step, 
  config 
}: { 
  step: Step; 
  config: typeof stepConfig[0];
}) {
  return (
    <View style={styles.step}>
      <View style={[styles.iconContainer, { backgroundColor: config.bgColor }]}>
        <Ionicons name={config.icon} size={14} color={config.color} />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.stepTitle} numberOfLines={1}>{step.title}</Text>
        <Text style={styles.stepSubtitle} numberOfLines={1}>{step.subtitle}</Text>
      </View>
    </View>
  );
});

export function StepIndicator({ steps }: StepIndicatorProps) {
  return (
    <View style={styles.container}>
      {steps.map((step, index) => (
        <StepItem 
          key={step.number} 
          step={step} 
          config={stepConfig[index] || stepConfig[0]} 
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: COLORS.stepsBg,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.black,
  },
  stepSubtitle: {
    fontSize: 7,
    color: COLORS.gray,
  },
});
