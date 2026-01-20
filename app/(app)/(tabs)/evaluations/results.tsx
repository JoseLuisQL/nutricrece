import { useCallback } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { YStack, XStack, Text, ScrollView } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Button } from '@components/ui/Button';
import { RecommendationCard } from '@components/results';
import type { Diagnosis, RiskLevel } from '@/types';

/**
 * Risk level configuration with colors and labels
 */
const RISK_LEVEL_CONFIG: Record<
  RiskLevel,
  { color: string; backgroundColor: string; label: string; description: string }
> = {
  very_low: {
    color: '#059669',
    backgroundColor: 'rgba(5, 150, 105, 0.1)',
    label: 'Muy Bajo',
    description: 'Los indicadores están dentro de los rangos normales.',
  },
  low: {
    color: '#22c55e',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    label: 'Bajo',
    description: 'Los indicadores sugieren bajo riesgo de anemia.',
  },
  medium: {
    color: '#f59e0b',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    label: 'Medio',
    description: 'Se recomienda seguimiento y consulta con un profesional de salud.',
  },
  high: {
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    label: 'Alto',
    description: 'Se recomienda consulta médica inmediata para evaluación adicional.',
  },
};

/**
 * Diagnosis configuration with labels
 */
const DIAGNOSIS_CONFIG: Record<Diagnosis, { label: string; color: string }> = {
  positive: {
    label: 'Indicadores Positivos',
    color: '#ef4444',
  },
  negative: {
    label: 'Indicadores Negativos',
    color: '#22c55e',
  },
};

/**
 * Progress bar component for probability display
 */
function ProbabilityBar({ probability }: { probability: number }) {
  // Determine color based on probability
  let barColor = '#22c55e'; // green for low
  if (probability > 70) {
    barColor = '#ef4444'; // red for high
  } else if (probability > 50) {
    barColor = '#f59e0b'; // orange for medium
  } else if (probability > 30) {
    barColor = '#eab308'; // yellow for low-medium
  }

  return (
    <YStack gap="$2">
      <XStack justifyContent="space-between" alignItems="center">
        <Text fontSize="$3" color="$textSecondary">
          Probabilidad de anemia
        </Text>
        <Text fontSize="$4" fontWeight="700" color="$textPrimary">
          {probability.toFixed(1)}%
        </Text>
      </XStack>
      <RNView style={styles.progressBarContainer}>
        <RNView
          style={[
            styles.progressBarFill,
            { width: `${Math.min(probability, 100)}%`, backgroundColor: barColor },
          ]}
        />
      </RNView>
    </YStack>
  );
}

/**
 * Risk level indicator component
 */
function RiskLevelIndicator({ riskLevel }: { riskLevel: RiskLevel }) {
  const config = RISK_LEVEL_CONFIG[riskLevel];

  return (
    <YStack
      backgroundColor={config.backgroundColor}
      padding="$4"
      borderRadius="$4"
      borderWidth={2}
      borderColor={config.color}
      gap="$3"
    >
      <XStack alignItems="center" gap="$3">
        {/* Icon based on risk level */}
        <RNView
          style={[
            styles.riskIcon,
            { backgroundColor: config.color },
          ]}
        >
          <Feather
            name={riskLevel === 'high' ? 'alert-triangle' : riskLevel === 'medium' ? 'alert-circle' : 'check-circle'}
            size={24}
            color="white"
          />
        </RNView>

        <YStack flex={1}>
          <Text fontSize="$2" color="$textSecondary" textTransform="uppercase">
            Nivel de Riesgo
          </Text>
          <Text fontSize="$6" fontWeight="700" color={config.color}>
            {config.label}
          </Text>
        </YStack>
      </XStack>

      <Text fontSize="$3" color="$textSecondary" lineHeight={20}>
        {config.description}
      </Text>
    </YStack>
  );
}

/**
 * Diagnosis display component
 */
function DiagnosisDisplay({ diagnosis }: { diagnosis: Diagnosis }) {
  const config = DIAGNOSIS_CONFIG[diagnosis];

  return (
    <YStack gap="$2">
      <Text fontSize="$3" color="$textSecondary">
        Resultado del Análisis
      </Text>
      <XStack
        backgroundColor={diagnosis === 'positive' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)'}
        padding="$3"
        borderRadius="$3"
        alignItems="center"
        gap="$2"
      >
        <Feather
          name={diagnosis === 'positive' ? 'alert-circle' : 'check-circle'}
          size={20}
          color={config.color}
        />
        <Text fontSize="$4" fontWeight="600" color={config.color}>
          {config.label}
        </Text>
      </XStack>
    </YStack>
  );
}

/**
 * Medical disclaimer component
 */
function MedicalDisclaimer() {
  return (
    <YStack
      backgroundColor="rgba(245, 158, 11, 0.1)"
      padding="$3"
      borderRadius="$3"
      borderWidth={1}
      borderColor="rgba(245, 158, 11, 0.3)"
    >
      <XStack gap="$2" alignItems="flex-start">
        <Feather name="alert-triangle" size={18} color="#f59e0b" style={{ marginTop: 2 }} />
        <YStack flex={1} gap="$1">
          <Text fontSize="$3" fontWeight="600" color="#b45309">
            Aviso Importante
          </Text>
          <Text fontSize="$2" color="#92400e" lineHeight={18}>
            Este resultado es una evaluación preventiva y NO constituye un diagnóstico médico.
            La detección de anemia requiere pruebas de laboratorio realizadas por profesionales de salud.
            Consulte siempre a un médico para obtener un diagnóstico definitivo.
          </Text>
        </YStack>
      </XStack>
    </YStack>
  );
}

/**
 * Simulation badge component
 */
function SimulationBadge() {
  return (
    <XStack
      backgroundColor="rgba(139, 92, 246, 0.1)"
      paddingHorizontal="$3"
      paddingVertical="$1"
      borderRadius="$2"
      alignItems="center"
      gap="$1"
      alignSelf="flex-start"
    >
      <Feather name="zap" size={14} color="#8b5cf6" />
      <Text fontSize="$2" color="#8b5cf6" fontWeight="500">
        Modo Simulación
      </Text>
    </XStack>
  );
}

export default function ResultsScreen() {
  const params = useLocalSearchParams<{
    diagnosis: Diagnosis;
    probability: string;
    riskLevel: RiskLevel;
    isSimulation: string;
    childId: string;
  }>();

  // Parse parameters with defaults
  const diagnosis = (params.diagnosis || 'negative') as Diagnosis;
  const probability = parseFloat(params.probability || '0');
  const riskLevel = (params.riskLevel || 'low') as RiskLevel;
  const isSimulation = params.isSimulation === 'true';

  const handleGoHome = useCallback(() => {
    router.replace('/(app)/(tabs)/evaluations');
  }, []);

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  return (
    <ScrollView
      flex={1}
      backgroundColor="$background"
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <YStack flex={1} padding="$4" gap="$4">
        {/* Header */}
        <YStack alignItems="center" gap="$2" paddingVertical="$4">
          <RNView style={[styles.headerIcon, { backgroundColor: RISK_LEVEL_CONFIG[riskLevel].color }]}>
            <Feather name="activity" size={32} color="white" />
          </RNView>
          <Text fontSize="$6" fontWeight="700" color="$textPrimary">
            Resultado de Evaluación
          </Text>
          {isSimulation && <SimulationBadge />}
        </YStack>

        {/* Risk Level Indicator */}
        <RiskLevelIndicator riskLevel={riskLevel} />

        {/* Probability Bar */}
        <YStack backgroundColor="$backgroundSecondary" padding="$4" borderRadius="$3">
          <ProbabilityBar probability={probability} />
        </YStack>

        {/* Diagnosis Display */}
        <YStack backgroundColor="$backgroundSecondary" padding="$4" borderRadius="$3">
          <DiagnosisDisplay diagnosis={diagnosis} />
        </YStack>

        {/* Recommendations based on risk level */}
        <RecommendationCard riskLevel={riskLevel} />

        {/* Medical Disclaimer */}
        <MedicalDisclaimer />

        {/* Actions */}
        <YStack gap="$3" paddingTop="$2">
          <Button variant="primary" size="large" onPress={handleNewEvaluation}>
            <XStack gap="$2" alignItems="center">
              <Feather name="plus-circle" size={18} color="white" />
              <Text color="white" fontWeight="600">
                Nueva Evaluación
              </Text>
            </XStack>
          </Button>

          <Button variant="outline" size="large" onPress={handleGoHome}>
            <XStack gap="$2" alignItems="center">
              <Feather name="home" size={18} color="#2196F3" />
              <Text color="#2196F3" fontWeight="600">
                Volver al Inicio
              </Text>
            </XStack>
          </Button>
        </YStack>
      </YStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  progressBarContainer: {
    height: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  riskIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
