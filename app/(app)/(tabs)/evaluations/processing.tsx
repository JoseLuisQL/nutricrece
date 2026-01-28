import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Pressable,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { isWeb, useMedia } from 'tamagui';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useAuthStore } from '@stores/authStore';
import { createEvaluation, simulateEvaluation } from '@services/evaluationService';
import type { RiskLevel, Diagnosis } from '@/types';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#E2E8F0',
  textPrimary: '#1F2937',
  textSecondary: '#64748B',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#0EA5E9',
  danger: '#EF4444',
};

const CIRCLE_SIZE = 160;
const STROKE_WIDTH = 8;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProcessingStage {
  title: string;
  steps: { text: string }[];
  disclaimer: string;
}

const stages: ProcessingStage[] = [
  {
    title: 'Preparando imagen para el estudio preventivo',
    steps: [
      { text: 'Subiendo imagen al servidor' },
      { text: 'Procesando datos de color' },
      { text: 'Analizando patrones' },
    ],
    disclaimer: 'Este estudio es preventivo y educativo, no reemplaza un diagnóstico médico.',
  },
  {
    title: 'Evaluando estudio preventivo',
    steps: [
      { text: 'Análisis de imagen completado' },
      { text: 'Comparación con modelos de salud' },
      { text: 'Generando resultados' },
    ],
    disclaimer: 'Recuerda: Este análisis es una herramienta preventiva, no un diagnóstico médico.',
  },
];

export default function ProcessingScreen() {
  const { childId, imageUri } = useLocalSearchParams<{ childId: string; imageUri: string }>();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [currentStage, setCurrentStage] = useState(0);
  const hasStartedRef = useRef(false);
  const media = useMedia();
  const token = useAuthStore((state) => state.token);

  // Animations
  const pulseScale = useSharedValue(1);
  const fadeIn = useSharedValue(0);

  // Calculate stroke dashoffset based on progress
  const strokeDashoffset = CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE;

  // Start animations
  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    fadeIn.value = withTiming(1, { duration: 500 });
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
  }));

  // Calculate completed steps based on progress
  const getCompletedSteps = useCallback(() => {
    if (progress >= 90) return [true, true, true];
    if (progress >= 60) return [true, true, false];
    if (progress >= 30) return [true, false, false];
    return [false, false, false];
  }, [progress]);

  const stage = stages[currentStage];
  const completedSteps = getCompletedSteps();

  // Process evaluation
  const processEvaluation = useCallback(async () => {
    if (!childId) {
      setError('ID del niño no proporcionado');
      return;
    }

    // Simulate progress while API call is in progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        return prev + 2;
      });
    }, 100);

    // Change to stage 2 at 50%
    const stageTimeout = setTimeout(() => {
      setCurrentStage(1);
    }, 2500);

    try {
      let result: {
        diagnosis: Diagnosis;
        probability: number;
        risk_level: RiskLevel;
        is_simulation: boolean;
      };

      // If we have a token and a real image, call the API
      if (token && imageUri && !imageUri.includes('pexels.com')) {
        const apiResult = await createEvaluation(token, childId, imageUri);
        
        if (!apiResult.success) {
          clearInterval(progressInterval);
          clearTimeout(stageTimeout);
          setError(apiResult.error);
          return;
        }

        result = {
          diagnosis: apiResult.data.diagnosis,
          probability: apiResult.data.probability,
          risk_level: apiResult.data.risk_level,
          is_simulation: apiResult.data.is_simulation,
        };
      } else {
        // Fallback to simulation for web/demo
        await new Promise((resolve) => setTimeout(resolve, 3000));
        const simResult = simulateEvaluation();
        result = {
          diagnosis: simResult.diagnosis,
          probability: simResult.probability,
          risk_level: simResult.risk_level,
          is_simulation: true,
        };
      }

      // Complete progress
      clearInterval(progressInterval);
      clearTimeout(stageTimeout);
      setProgress(100);
      setCurrentStage(1);

      // Navigate to results
      setTimeout(() => {
        router.replace({
          pathname: '/(app)/(tabs)/evaluations/results',
          params: {
            diagnosis: result.diagnosis,
            probability: result.probability.toFixed(1),
            riskLevel: result.risk_level,
            isSimulation: result.is_simulation.toString(),
            childId: childId || '',
          },
        });
      }, 500);
    } catch (err) {
      clearInterval(progressInterval);
      clearTimeout(stageTimeout);
      setError(err instanceof Error ? err.message : 'Error al procesar la evaluación');
    }
  }, [childId, imageUri, token]);

  // Start processing
  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    processEvaluation();
  }, [processEvaluation]);

  const handleRetry = useCallback(() => {
    setError(null);
    setProgress(0);
    setCurrentStage(0);
    hasStartedRef.current = false;
    processEvaluation();
  }, [processEvaluation]);

  const handleCancel = useCallback(() => {
    router.back();
  }, []);

  // Shared content component
  const renderContent = () => (
    <>
      {/* Progress Circle */}
      <View style={styles.progressContainer}>
        <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.progressSvg}>
          {/* Background circle */}
          <Circle
            cx={CIRCLE_SIZE / 2}
            cy={CIRCLE_SIZE / 2}
            r={RADIUS}
            stroke={COLORS.grayLight}
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />
          {/* Progress circle */}
          <Circle
            cx={CIRCLE_SIZE / 2}
            cy={CIRCLE_SIZE / 2}
            r={RADIUS}
            stroke={COLORS.primary}
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${CIRCLE_SIZE / 2} ${CIRCLE_SIZE / 2})`}
          />
        </Svg>
        
        {/* Center content */}
        <View style={styles.progressCenter}>
          <Animated.View style={[styles.iconWrapper, pulseStyle]}>
            {currentStage === 0 ? (
              <View style={styles.iconContainer}>
                <Ionicons name="cloud-upload" size={32} color={COLORS.primary} />
              </View>
            ) : (
              <View style={styles.iconContainer}>
                <Ionicons name="analytics" size={32} color={COLORS.primary} />
              </View>
            )}
          </Animated.View>
          <Text style={styles.percentageText}>{progress}%</Text>
        </View>
      </View>

      {/* Title */}
      <Text style={styles.title}>{stage.title}</Text>

      {/* Steps */}
      <View style={styles.stepsContainer}>
        {stage.steps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={[
              styles.stepIconContainer,
              completedSteps[index] && styles.stepIconContainerCompleted
            ]}>
              {completedSteps[index] ? (
                <Ionicons name="checkmark" size={14} color={COLORS.white} />
              ) : (
                <Ionicons name="time-outline" size={14} color={COLORS.warning} />
              )}
            </View>
            <Text
              style={[
                styles.stepText,
                completedSteps[index] && styles.stepTextCompleted,
              ]}
            >
              {step.text}
            </Text>
          </View>
        ))}
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimerContainer}>
        <Ionicons name="information-circle" size={20} color={COLORS.primary} />
        <Text style={styles.disclaimerText}>{stage.disclaimer}</Text>
      </View>
    </>
  );

  // Error state
  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.card}>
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
      </View>
    );
  }

  // Web Layout - Centered card without curved header
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.webCard, fadeStyle]}>
            {/* Cancel button */}
            <Pressable style={styles.webCancelButton} onPress={handleCancel}>
              <Ionicons name="close" size={20} color={COLORS.gray} />
              <Text style={styles.webCancelText}>Cancelar</Text>
            </Pressable>

            {renderContent()}
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButtonHeader} onPress={handleCancel}>
          <Ionicons name="close" size={24} color={COLORS.white} />
        </Pressable>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Card */}
      <Animated.View style={[styles.card, fadeStyle]}>
        {renderContent()}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButtonHeader: {
    position: 'absolute',
    left: 20,
    top: Platform.OS === 'ios' ? 60 : 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 70,
  },
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    flex: 1,
    marginBottom: 32,
  },
  progressContainer: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignSelf: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  progressSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  progressCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    marginBottom: 4,
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentageText: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 24,
  },
  stepsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.grayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconContainerCompleted: {
    backgroundColor: COLORS.success,
  },
  stepText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  stepTextCompleted: {
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginTop: 'auto',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  errorContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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

  // Web styles
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 480,
    minHeight: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  webCancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  webCancelText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
});
