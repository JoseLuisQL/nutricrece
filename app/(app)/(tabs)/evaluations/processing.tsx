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
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useAuthStore } from '@stores/authStore';
import { createEvaluation, simulateEvaluation } from '@services/evaluationService';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  InfoTip,
} from '@components/children';
import type { RiskLevel, Diagnosis } from '@/types';

const CIRCLE_SIZE = 180;
const STROKE_WIDTH = 10;
const RADIUS_CIRCLE = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS_CIRCLE;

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
  const isWebPlatform = Platform.OS === 'web';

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

  // Error state with neumorphism
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <View style={[
          styles.errorCard,
          NEUMORPHISM.raised,
          isWebPlatform && WEB_NEUMORPHISM.card,
        ]}>
          <View style={[styles.errorIconContainer, NEUMORPHISM.pressed]}>
            <Ionicons name="alert-circle" size={56} color={COLORS.danger} />
          </View>
          <Text style={styles.errorTitle}>Error de procesamiento</Text>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.errorButtons}>
            <Pressable 
              style={[
                styles.errorButtonOutline,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]} 
              onPress={handleCancel}
            >
              <Text style={styles.errorButtonOutlineText}>Cancelar</Text>
            </Pressable>
            <Pressable 
              style={[
                styles.errorButtonPrimary,
                NEUMORPHISM.raised,
                isWebPlatform && WEB_NEUMORPHISM.raised,
              ]} 
              onPress={handleRetry}
            >
              <Text style={styles.errorButtonPrimaryText}>Reintentar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // Web Layout with neumorphism
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Breadcrumb */}
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable style={styles.webBreadcrumb} onPress={handleCancel}>
              <Ionicons name="close" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webBreadcrumbText}>Cancelar evaluación</Text>
            </Pressable>
          </Animated.View>

          {/* Main Content Card */}
          <View style={styles.webContentWrapper}>
            <Animated.View 
              style={[
                styles.webProcessingCard,
                fadeStyle,
                NEUMORPHISM.raised,
                isWebPlatform && WEB_NEUMORPHISM.card,
              ]} 
              entering={FadeInDown.duration(400)}
            >
              {/* Progress Circle */}
              <View style={styles.progressContainer}>
                <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.progressSvg}>
                  {/* Background circle */}
                  <Circle
                    cx={CIRCLE_SIZE / 2}
                    cy={CIRCLE_SIZE / 2}
                    r={RADIUS_CIRCLE}
                    stroke="rgba(0,0,0,0.05)"
                    strokeWidth={STROKE_WIDTH}
                    fill="transparent"
                  />
                  {/* Progress circle */}
                  <Circle
                    cx={CIRCLE_SIZE / 2}
                    cy={CIRCLE_SIZE / 2}
                    r={RADIUS_CIRCLE}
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
                    <View style={[styles.iconContainer, NEUMORPHISM.raisedSoft]}>
                      <Ionicons 
                        name={currentStage === 0 ? "cloud-upload" : "analytics"} 
                        size={40} 
                        color={COLORS.primary} 
                      />
                    </View>
                  </Animated.View>
                  <Text style={styles.percentageText}>{progress}%</Text>
                </View>
              </View>

              {/* Title */}
              <Text style={styles.webTitle}>{stage.title}</Text>

              {/* Steps */}
              <View style={styles.stepsContainer}>
                {stage.steps.map((step, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.stepRow,
                      NEUMORPHISM.raisedSoft,
                      isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
                    ]}
                  >
                    <View style={[
                      styles.stepIconContainer,
                      completedSteps[index] && styles.stepIconContainerCompleted
                    ]}>
                      {completedSteps[index] ? (
                        <Ionicons name="checkmark" size={16} color={COLORS.white} />
                      ) : (
                        <Ionicons name="time-outline" size={16} color={COLORS.warning} />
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
              <View style={[styles.disclaimerContainer, NEUMORPHISM.pressed]}>
                <Ionicons name="information-circle" size={20} color={COLORS.primary} />
                <Text style={styles.disclaimerText}>{stage.disclaimer}</Text>
              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout with neumorphism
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
      <Animated.View style={[
        styles.card,
        fadeStyle,
        NEUMORPHISM.raised,
        isWebPlatform && WEB_NEUMORPHISM.card,
      ]}>
        {/* Progress Circle */}
        <View style={styles.progressContainer}>
          <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.progressSvg}>
            {/* Background circle */}
            <Circle
              cx={CIRCLE_SIZE / 2}
              cy={CIRCLE_SIZE / 2}
              r={RADIUS_CIRCLE}
              stroke="rgba(0,0,0,0.05)"
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
            />
            {/* Progress circle */}
            <Circle
              cx={CIRCLE_SIZE / 2}
              cy={CIRCLE_SIZE / 2}
              r={RADIUS_CIRCLE}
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
              <View style={[styles.iconContainer, NEUMORPHISM.raisedSoft]}>
                <Ionicons 
                  name={currentStage === 0 ? "cloud-upload" : "analytics"} 
                  size={36} 
                  color={COLORS.primary} 
                />
              </View>
            </Animated.View>
            <Text style={styles.percentageText}>{progress}%</Text>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>{stage.title}</Text>

        {/* Steps */}
        <View style={styles.stepsContainer}>
          {stage.steps.map((step, index) => (
            <View 
              key={index} 
              style={[
                styles.stepRow,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}
            >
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
        <View style={[styles.disclaimerContainer, NEUMORPHISM.pressed]}>
          <Ionicons name="information-circle" size={20} color={COLORS.primary} />
          <Text style={styles.disclaimerText}>{stage.disclaimer}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xxl,
  },

  // Header - Mobile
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

  // Card - Mobile with neumorphism
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    flex: 1,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },

  // Progress Circle
  progressContainer: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignSelf: 'center',
    marginBottom: SPACING.xxl,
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
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  percentageText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },

  // Title
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: SPACING.xxl,
  },

  // Steps with neumorphism
  stepsContainer: {
    gap: SPACING.md,
    marginBottom: SPACING.xxl,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  stepIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconContainerCompleted: {
    backgroundColor: COLORS.success,
  },
  stepText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    flex: 1,
  },
  stepTextCompleted: {
    color: COLORS.textPrimary,
    fontWeight: '500',
  },

  // Disclaimer with neumorphism
  disclaimerContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginTop: 'auto',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 20,
  },

  // Error styles with neumorphism
  errorCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxxl,
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  errorIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.danger,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  errorButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  errorButtonOutline: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  errorButtonOutlineText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  errorButtonPrimary: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.primary,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  errorButtonPrimaryText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },

  // Web styles with neumorphism
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
  },

  // Web Breadcrumb
  webBreadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.xxxl,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  webBreadcrumbText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // Web Content Wrapper
  webContentWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 500,
  },

  // Web Processing Card with neumorphism
  webProcessingCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: 48,
    width: '100%',
    maxWidth: 520,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },

  // Web Title
  webTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: SPACING.xxl,
  },
});
