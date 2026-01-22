import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#0D9488',
  black: '#1A1A1A',
  gray: '#6B7280',
  stepsBg: '#CCFBF1',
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
        <Ionicons name={config.icon} size={24} color={config.color} />
      </View>
      <Text style={styles.stepTitle}>
        {step.number}. {step.title}
      </Text>
      <Text style={styles.stepSubtitle}>({step.subtitle})</Text>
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
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingVertical: 16,
    backgroundColor: COLORS.stepsBg,
    borderRadius: 24,
    marginHorizontal: 16,
  },
  step: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 4,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.black,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 9,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 2,
  },
});
