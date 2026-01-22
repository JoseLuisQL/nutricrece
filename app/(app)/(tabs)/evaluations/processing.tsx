import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Pressable,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { CaptureHeader } from '@components/camera';
import type { RiskLevel, Diagnosis } from '@/types';

const COLORS = {
  primary: '#0D9488',
  primaryLight: '#14B8A6',
  background: '#E8F5F3',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#E2E8F0',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#0EA5E9',
  danger: '#EF4444',
};

interface ProcessingStage {
  title: string;
  steps: { text: string }[];
  disclaimer: string;
}

const stages: ProcessingStage[] = [
  {
    title: 'Preparando imagen\npara el estudio\npreventivo',
    steps: [
      { text: 'Verificando calidad de la imagen' },
      { text: 'Procesando datos de color' },
      { text: 'Comparando con patrones saludables' },
    ],
    disclaimer: 'Este estudio es preventivo y educativo, no reemplaza un diagnostico medico. Gracias por cuidar tu salud!',
  },
  {
    title: 'Evaluando\nestudio\npreventivo',
    steps: [
      { text: 'Analisis de imagen completado' },
      { text: 'Comparacion con modelos de salud' },
      { text: 'Generando resultados personalizados' },
    ],
    disclaimer: 'Recuerda: Este analisis es una herramienta preventiva y educativa, no un diagnostico medico profesional. Gracias por confiar en NutriCrece!',
  },
];

export default function ProcessingScreen() {
  const { childId } = useLocalSearchParams<{ childId: string; imageUri: string }>();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const hasStartedRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Derive stage and completed steps from progress
  const currentStage = useMemo(() => (progress >= 60 ? 1 : 0), [progress]);
  
  const completedSteps = useMemo(() => {
    if (progress >= 75) return [true, true, true];
    if (progress >= 45) return [true, true, false];
    if (progress >= 20) return [true, false, false];
    return [false, false, false];
  }, [progress]);

  const stage = stages[currentStage];
  const displaySteps = currentStage === 0 ? completedSteps : [true, completedSteps[1], completedSteps[2]];

  const navigateToResults = useCallback(() => {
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
  }, [childId]);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        const newProgress = prev + 1;
        if (newProgress >= 100) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          navigateToResults();
          return 100;
        }
        return newProgress;
      });
    }, 80);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [navigateToResults]);

  const handleRetry = useCallback(() => {
    setError(null);
    setProgress(0);
    hasStartedRef.current = false;
  }, []);

  const handleCancel = useCallback(() => {
    router.back();
  }, []);

  if (error) {
    return (
      <View style={styles.container}>
        <CaptureHeader showCameraButton={false} />
        <View style={styles.errorContent}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
          </View>
          <Text style={styles.errorTitle}>Error de procesamiento</Text>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.errorButtons}>
            <Pressable style={styles.errorButtonOutline} onPress={handleCancel}>
              <Text style={styles.errorButtonOutlineText}>Cancelar</Text>
            </Pressable>
            <Pressable style={styles.errorButtonPrimary} onPress={handleRetry}>
              <Text style={styles.errorButtonPrimaryText}>Reintentar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CaptureHeader showCameraButton={false} />

      <View style={styles.content}>
        {/* Progress circle */}
        <View style={styles.progressContainer}>
          <View style={styles.progressCircle}>
            <View style={styles.progressInner}>
              {currentStage === 0 ? (
                <View style={styles.iconWrapper}>
                  <Ionicons name="search" size={48} color={COLORS.primaryLight} />
                  <View style={styles.eyeIcon}>
                    <Ionicons name="eye" size={24} color={COLORS.primaryLight} />
                  </View>
                </View>
              ) : (
                <View style={styles.iconWrapper}>
                  <Ionicons name="analytics" size={48} color={COLORS.primaryLight} />
                  <View style={styles.settingsIcon}>
                    <Ionicons name="settings" size={20} color={COLORS.primaryLight} />
                  </View>
                </View>
              )}
              <Text style={styles.percentageText}>{progress}%</Text>
            </View>
          </View>
          <Spinner size="large" color={COLORS.primaryLight} style={styles.spinner} />
        </View>

        {/* Title */}
        <Text style={styles.title}>{stage.title}</Text>

        {/* Steps */}
        <View style={styles.stepsContainer}>
          {stage.steps.map((step, index) => (
            <View key={index} style={styles.stepRow}>
              <View style={styles.stepIcon}>
                {displaySteps[index] ? (
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                ) : (
                  <Ionicons name="hourglass" size={20} color={COLORS.warning} />
                )}
              </View>
              <Text
                style={[
                  styles.stepText,
                  displaySteps[index] && styles.stepTextCompleted,
                ]}
              >
                {step.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerContainer}>
          <View style={styles.disclaimerIcon}>
            <Ionicons name="bulb" size={20} color={COLORS.info} />
          </View>
          <Text style={styles.disclaimerText}>{stage.disclaimer}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  progressContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    position: 'relative',
  },
  progressCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 12,
    borderColor: COLORS.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    position: 'absolute',
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  eyeIcon: {
    position: 'absolute',
    bottom: -8,
    right: -8,
  },
  settingsIcon: {
    position: 'absolute',
    top: -4,
    right: -8,
  },
  percentageText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 32,
  },
  stepsContainer: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stepIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    flex: 1,
  },
  stepTextCompleted: {
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: '#E0F2FE',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    marginTop: 'auto',
    marginBottom: 32,
  },
  disclaimerIcon: {
    marginTop: 2,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 14,
    color: '#0369A1',
    lineHeight: 20,
  },
  errorContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.danger,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  errorButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  errorButtonOutline: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  errorButtonOutlineText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  errorButtonPrimary: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
  },
  errorButtonPrimaryText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
});
