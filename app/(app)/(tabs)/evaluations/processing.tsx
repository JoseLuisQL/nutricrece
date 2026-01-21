import { useState, useEffect, useCallback, useRef } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { YStack, XStack, Text, Spinner } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import type { RiskLevel, Diagnosis } from '@/types';

const COLORS = {
  primary: '#2B8B7B',
  primaryLight: '#B8E0D4',
  background: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  danger: '#EF4444',
};

type ProcessingStep = 'uploading' | 'analyzing' | 'evaluating' | 'complete' | 'error';

interface StepInfo {
  id: ProcessingStep;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  description: string;
}

const PROCESSING_STEPS: StepInfo[] = [
  {
    id: 'uploading',
    icon: 'upload-cloud',
    title: 'Subiendo imagen',
    description: 'Enviando la imagen de manera segura...',
  },
  {
    id: 'analyzing',
    icon: 'search',
    title: 'Analizando imagen',
    description: 'Procesando la calidad de la imagen...',
  },
  {
    id: 'evaluating',
    icon: 'activity',
    title: 'Evaluando indicadores',
    description: 'Analizando la conjuntiva ocular...',
  },
];

function StepIndicator({
  step,
  currentStep,
  index,
}: {
  step: StepInfo;
  currentStep: ProcessingStep;
  index: number;
}) {
  const stepOrder = ['uploading', 'analyzing', 'evaluating', 'complete'];
  const currentIndex = stepOrder.indexOf(currentStep);
  const stepIndex = stepOrder.indexOf(step.id);

  const isCompleted = stepIndex < currentIndex;
  const isCurrent = step.id === currentStep;

  return (
    <XStack gap="$3" alignItems="center" marginBottom="$3">
      <RNView
        style={[
          styles.stepCircle,
          isCompleted && styles.stepCircleCompleted,
          isCurrent && styles.stepCircleCurrent,
        ]}
      >
        {isCompleted ? (
          <Feather name="check" size={20} color={COLORS.white} />
        ) : (
          <Text
            fontSize="$3"
            fontWeight="600"
            color={isCurrent ? COLORS.white : COLORS.textSecondary}
          >
            {index + 1}
          </Text>
        )}
      </RNView>
      <YStack flex={1}>
        <Text
          fontSize="$3"
          fontWeight={isCurrent ? '600' : '400'}
          color={isCompleted || isCurrent ? COLORS.textPrimary : COLORS.textSecondary}
        >
          {step.title}
        </Text>
        {isCurrent && (
          <Text fontSize="$2" color={COLORS.textSecondary}>
            {step.description}
          </Text>
        )}
      </YStack>
    </XStack>
  );
}

export default function ProcessingScreen() {
  const { childId } = useLocalSearchParams<{ childId: string; imageUri: string }>();
  const [currentStep, setCurrentStep] = useState<ProcessingStep>('uploading');
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);

  const simulateProcessing = useCallback(async () => {
    try {
      // Step 1: Uploading (simulate)
      setCurrentStep('uploading');
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Step 2: Analyzing
      setCurrentStep('analyzing');
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 3: Evaluating
      setCurrentStep('evaluating');
      await new Promise((resolve) => setTimeout(resolve, 2500));

      // Complete - simulate random result for demo
      setCurrentStep('complete');

      // Generate simulated result
      const probability = Math.random() * 100;
      let riskLevel: RiskLevel = 'very_low';
      let diagnosis: Diagnosis = 'negative';

      if (probability > 70) {
        riskLevel = 'high';
        diagnosis = 'positive';
      } else if (probability > 50) {
        riskLevel = 'medium';
        diagnosis = 'positive';
      } else if (probability > 30) {
        riskLevel = 'low';
        diagnosis = 'negative';
      }

      // Navigate to results
      setTimeout(() => {
        router.replace({
          pathname: '/(app)/(tabs)/evaluations/results',
          params: {
            diagnosis,
            probability: probability.toFixed(1),
            riskLevel,
            isSimulation: 'true',
            childId: childId || '',
          },
        });
      }, 500);
    } catch (_err) {
      setCurrentStep('error');
      setError('Error al procesar la imagen. Por favor, intenta de nuevo.');
    }
  }, [childId]);

  useEffect(() => {
    // Only start processing once
    if (!hasStarted.current) {
      hasStarted.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      simulateProcessing();
    }
  }, [simulateProcessing]);

  const handleRetry = () => {
    setError(null);
    hasStarted.current = false;
    simulateProcessing();
  };

  const handleCancel = () => {
    router.back();
  };

  // Error state
  if (currentStep === 'error') {
    return (
      <YStack
        flex={1}
        backgroundColor={COLORS.background}
        justifyContent="center"
        alignItems="center"
        padding="$4"
        gap="$4"
      >
        <RNView style={styles.errorIconContainer}>
          <Feather name="alert-circle" size={48} color={COLORS.danger} />
        </RNView>
        <Text fontSize="$5" fontWeight="600" color={COLORS.danger} textAlign="center">
          Error de procesamiento
        </Text>
        <Text fontSize="$3" color={COLORS.textSecondary} textAlign="center">
          {error}
        </Text>
        <XStack gap="$3" marginTop="$4">
          <RNView style={styles.button}>
            <Text style={styles.buttonTextOutline} onPress={handleCancel}>
              Cancelar
            </Text>
          </RNView>
          <RNView style={[styles.button, styles.buttonPrimary]}>
            <Text style={styles.buttonText} onPress={handleRetry}>
              Reintentar
            </Text>
          </RNView>
        </XStack>
      </YStack>
    );
  }

  return (
    <YStack flex={1} backgroundColor={COLORS.background} padding="$4">
      {/* Header */}
      <YStack alignItems="center" marginTop="$8" marginBottom="$6">
        <Spinner size="large" color={COLORS.primary} />
        <Text fontSize="$5" fontWeight="700" color={COLORS.textPrimary} marginTop="$4">
          Procesando Evaluación
        </Text>
        <Text fontSize="$3" color={COLORS.textSecondary} textAlign="center" marginTop="$2">
          Por favor espera mientras analizamos la imagen...
        </Text>
      </YStack>

      {/* Progress steps */}
      <YStack
        backgroundColor={COLORS.white}
        padding="$4"
        borderRadius="$4"
        elevation={2}
        shadowColor="#000"
        shadowOffset={{ width: 0, height: 2 }}
        shadowOpacity={0.1}
        shadowRadius={8}
      >
        {PROCESSING_STEPS.map((step, index) => (
          <StepIndicator
            key={step.id}
            step={step}
            currentStep={currentStep}
            index={index}
          />
        ))}
      </YStack>

      {/* Disclaimer */}
      <YStack
        backgroundColor="rgba(43, 139, 123, 0.1)"
        padding="$3"
        borderRadius="$3"
        marginTop="$6"
      >
        <XStack gap="$2" alignItems="flex-start">
          <Feather name="info" size={18} color={COLORS.primary} style={{ marginTop: 2 }} />
          <Text fontSize="$2" color={COLORS.textSecondary} flex={1} lineHeight={18}>
            Este análisis es solo una evaluación preventiva. No reemplaza un diagnóstico médico
            profesional. Consulta siempre a un especialista de salud.
          </Text>
        </XStack>
      </YStack>
    </YStack>
  );
}

const styles = StyleSheet.create({
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleCompleted: {
    backgroundColor: COLORS.primary,
  },
  stepCircleCurrent: {
    backgroundColor: COLORS.primary,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  buttonTextOutline: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
});
