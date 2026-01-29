import { useCallback, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  Pressable,
  Platform,
  Image,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { isWeb, useMedia } from 'tamagui';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import {
  COLORS,
  SHADOWS,
  RADIUS,
  SPACING,
  ActionButton,
  InfoTip,
} from '@components/children';
import type { Diagnosis, RiskLevel } from '@/types';

const RISK_LEVEL_CONFIG: Record<
  RiskLevel,
  { color: string; bgColor: string; label: string; description: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  very_low: {
    color: COLORS.success,
    bgColor: COLORS.successLight,
    label: 'Muy Bajo',
    description: 'Los indicadores están dentro de los rangos normales. Continúa con los hábitos saludables.',
    icon: 'checkmark-circle',
  },
  low: {
    color: COLORS.success,
    bgColor: COLORS.successLight,
    label: 'Bajo',
    description: 'Los indicadores sugieren bajo riesgo de anemia. Mantén una alimentación balanceada.',
    icon: 'checkmark-circle',
  },
  medium: {
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    label: 'Medio',
    description: 'Se recomienda seguimiento y consulta con un profesional de salud para evaluación.',
    icon: 'alert-circle',
  },
  high: {
    color: COLORS.danger,
    bgColor: COLORS.dangerLight,
    label: 'Alto',
    description: 'Se recomienda consulta médica inmediata para evaluación adicional y pruebas de laboratorio.',
    icon: 'warning',
  },
};

export default function ResultsScreen() {
  const media = useMedia();
  const params = useLocalSearchParams<{
    diagnosis: Diagnosis;
    probability: string;
    riskLevel: RiskLevel;
    isSimulation: string;
    childId: string;
  }>();

  const probability = parseFloat(params.probability || '0');
  const riskLevel = (params.riskLevel || 'low') as RiskLevel;
  const isSimulation = params.isSimulation === 'true';
  const config = RISK_LEVEL_CONFIG[riskLevel];

  // Animations
  const iconScale = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const progressWidth = useSharedValue(0);

  useEffect(() => {
    iconScale.value = withSequence(
      withTiming(1.1, { duration: 400, easing: Easing.out(Easing.back(1.5)) }),
      withTiming(1, { duration: 200 })
    );
    contentOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));
    progressWidth.value = withDelay(600, withTiming(Math.min(probability, 100), { duration: 800, easing: Easing.out(Easing.ease) }));
  }, []);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const contentAnimStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const progressAnimStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  const handleNewCapture = useCallback(() => {
    router.replace('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleGoHome = useCallback(() => {
    router.replace('/(app)/(tabs)/evaluations');
  }, []);

  const handleViewHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  // Web Layout - Full width dashboard
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Breadcrumb */}
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable style={styles.webBreadcrumb} onPress={handleGoHome}>
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webBreadcrumbText}>Evaluaciones</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
              <Text style={styles.webBreadcrumbCurrent}>Resultados</Text>
            </Pressable>
          </Animated.View>

          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webPageTitle}>
                {riskLevel === 'high' || riskLevel === 'medium' 
                  ? 'Resultado de la Evaluación' 
                  : 'Imagen Guardada Exitosamente'}
              </Text>
              <Text style={styles.webPageSubtitle}>
                {config.description}
              </Text>
            </View>
          </Animated.View>

          {/* Main Content - Two Columns */}
          <View style={styles.webMainContent}>
            {/* Left Column - Result Card */}
            <Animated.View style={styles.webResultColumn} entering={FadeInDown.delay(100).duration(400)}>
              {/* Result Header Card */}
              <View style={styles.webResultCard}>
                {/* Icon */}
                <Animated.View style={[styles.webIconContainer, { backgroundColor: config.bgColor }, iconAnimStyle]}>
                  <View style={[styles.webIconCircle, { borderColor: config.color }]}>
                    <Ionicons name={config.icon} size={48} color={config.color} />
                  </View>
                </Animated.View>

                <Animated.View style={contentAnimStyle}>
                  {/* Simulation badge */}
                  {isSimulation && (
                    <View style={styles.simulationBadge}>
                      <Ionicons name="flash" size={14} color="#8B5CF6" />
                      <Text style={styles.simulationText}>Modo Simulación</Text>
                    </View>
                  )}

                  {/* Risk Level */}
                  <View style={styles.webRiskLevelContainer}>
                    <Text style={styles.webRiskLabel}>NIVEL DE RIESGO</Text>
                    <View style={styles.webRiskBadgeContainer}>
                      <View style={[styles.webRiskBadge, { backgroundColor: config.bgColor }]}>
                        <Ionicons name={config.icon} size={20} color={config.color} />
                        <Text style={[styles.webRiskBadgeText, { color: config.color }]}>
                          {config.label}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Probability */}
                  <View style={styles.webProbabilityContainer}>
                    <View style={styles.webProbabilityHeader}>
                      <Text style={styles.webProbabilityLabel}>Probabilidad de anemia</Text>
                      <Text style={[styles.webProbabilityValue, { color: config.color }]}>
                        {probability.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={styles.webProgressBarContainer}>
                      <Animated.View 
                        style={[
                          styles.webProgressBarFill, 
                          { backgroundColor: config.color },
                          progressAnimStyle
                        ]} 
                      />
                    </View>
                  </View>
                </Animated.View>
              </View>
            </Animated.View>

            {/* Right Column - Info & Actions */}
            <Animated.View style={styles.webInfoColumn} entering={FadeInDown.delay(200).duration(400)}>
              {/* What's Next Card */}
              <View style={styles.webInfoCard}>
                <View style={styles.webInfoHeader}>
                  <View style={styles.webInfoIconContainer}>
                    <Ionicons name="bulb" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webInfoTitle}>¿Qué sigue?</Text>
                </View>
                <Text style={styles.webInfoText}>
                  {riskLevel === 'high' || riskLevel === 'medium'
                    ? 'Te recomendamos consultar con un profesional de salud para realizar pruebas de laboratorio y obtener un diagnóstico definitivo.'
                    : 'Nuestro equipo revisará la imagen y te notificará los resultados en un plazo de 24-48 horas. Recuerda mantener una alimentación saludable.'}
                </Text>
              </View>

              {/* Recommendations Card */}
              <View style={styles.webRecommendationsCard}>
                <Text style={styles.webRecommendationsTitle}>Recomendaciones</Text>
                <View style={styles.webRecommendationsList}>
                  <View style={styles.webRecommendationItem}>
                    <View style={[styles.webRecommendationIcon, { backgroundColor: '#D1FAE5' }]}>
                      <Ionicons name="nutrition" size={16} color="#10B981" />
                    </View>
                    <Text style={styles.webRecommendationText}>
                      Incluye alimentos ricos en hierro en la dieta
                    </Text>
                  </View>
                  <View style={styles.webRecommendationItem}>
                    <View style={[styles.webRecommendationIcon, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="sunny" size={16} color="#F59E0B" />
                    </View>
                    <Text style={styles.webRecommendationText}>
                      Consume vitamina C para mejor absorción de hierro
                    </Text>
                  </View>
                  <View style={styles.webRecommendationItem}>
                    <View style={[styles.webRecommendationIcon, { backgroundColor: '#DBEAFE' }]}>
                      <Ionicons name="calendar" size={16} color="#3B82F6" />
                    </View>
                    <Text style={styles.webRecommendationText}>
                      Realiza evaluaciones periódicas de seguimiento
                    </Text>
                  </View>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.webActionsContainer}>
                <Pressable 
                  style={({ pressed }) => [styles.webPrimaryButton, pressed && styles.buttonPressed]} 
                  onPress={handleNewCapture}
                >
                  <Ionicons name="camera" size={20} color={COLORS.white} />
                  <Text style={styles.webPrimaryButtonText}>Nueva Evaluación</Text>
                </Pressable>

                <View style={styles.webSecondaryButtons}>
                  <Pressable 
                    style={({ pressed }) => [styles.webSecondaryButton, pressed && styles.buttonPressed]} 
                    onPress={handleViewHistory}
                  >
                    <Ionicons name="time" size={18} color={COLORS.primary} />
                    <Text style={styles.webSecondaryButtonText}>Ver Historial</Text>
                  </Pressable>
                  
                  <Pressable 
                    style={({ pressed }) => [styles.webSecondaryButton, pressed && styles.buttonPressed]} 
                    onPress={handleGoHome}
                  >
                    <Ionicons name="home" size={18} color={COLORS.primary} />
                    <Text style={styles.webSecondaryButtonText}>Ir al Inicio</Text>
                  </Pressable>
                </View>
              </View>
            </Animated.View>
          </View>

          {/* Disclaimer */}
          <InfoTip 
            text="Este resultado es una evaluación preventiva y NO constituye un diagnóstico médico. Consulta siempre con un profesional de salud."
            style={{ marginTop: SPACING.xxxl }}
          />
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButtonHeader} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Card */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Success icon */}
          <Animated.View style={[styles.iconContainer, { backgroundColor: config.bgColor }, iconAnimStyle]}>
            <View style={[styles.iconCircle, { borderColor: config.color }]}>
              <Ionicons name={config.icon} size={48} color={config.color} />
            </View>
          </Animated.View>

          <Animated.View style={contentAnimStyle}>
            {/* Title */}
            <Text style={styles.title}>
              {riskLevel === 'high' || riskLevel === 'medium' 
                ? 'Resultado de la evaluación' 
                : 'Imagen guardada exitosamente!'}
            </Text>

            {/* Description */}
            <Text style={styles.description}>
              {config.description}
            </Text>

            {/* Simulation badge */}
            {isSimulation && (
              <View style={styles.simulationBadge}>
                <Ionicons name="flash" size={14} color="#8B5CF6" />
                <Text style={styles.simulationText}>Modo Simulación</Text>
              </View>
            )}

            {/* Result card */}
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <View style={[styles.resultIconContainer, { backgroundColor: config.color }]}>
                  <Ionicons name={config.icon} size={20} color={COLORS.white} />
                </View>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultLabel}>NIVEL DE RIESGO</Text>
                  <Text style={[styles.resultValue, { color: config.color }]}>{config.label}</Text>
                </View>
              </View>

              {/* Probability bar */}
              <View style={styles.probabilityContainer}>
                <View style={styles.probabilityHeader}>
                  <Text style={styles.probabilityLabel}>Probabilidad de anemia</Text>
                  <Text style={[styles.probabilityValue, { color: config.color }]}>{probability.toFixed(1)}%</Text>
                </View>
                <View style={styles.progressBarContainer}>
                  <Animated.View 
                    style={[
                      styles.progressBarFill, 
                      { backgroundColor: config.color },
                      progressAnimStyle
                    ]} 
                  />
                </View>
              </View>
            </View>

            {/* Info card */}
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>¿Qué sigue?</Text>
              <Text style={styles.infoText}>
                {riskLevel === 'high' || riskLevel === 'medium'
                  ? 'Te recomendamos consultar con un profesional de salud para realizar pruebas de laboratorio y obtener un diagnóstico definitivo.'
                  : 'Nuestro equipo revisará la imagen y te notificará los resultados en un plazo de 24-48 horas. Recuerda mantener una alimentación saludable.'}
              </Text>
            </View>

            {/* Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <Ionicons name="information-circle" size={18} color={COLORS.primary} />
              <Text style={styles.disclaimerText}>
                Este resultado es una evaluación preventiva y NO constituye un diagnóstico médico.
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.actionsContainer}>
              <Pressable 
                style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]} 
                onPress={handleNewCapture}
              >
                <Ionicons name="camera" size={20} color={COLORS.white} />
                <Text style={styles.primaryButtonText}>Nueva captura</Text>
              </Pressable>

              <Pressable 
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]} 
                onPress={handleGoHome}
              >
                <Ionicons name="home" size={20} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>Ir al inicio</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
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

  // ScrollView - Mobile
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Card - Mobile
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    ...SHADOWS.lg,
  },

  // Icon - Mobile
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Title - Mobile
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },

  // Simulation Badge
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
    marginBottom: 20,
  },
  simulationText: {
    fontSize: 12,
    color: '#8B5CF6',
    fontWeight: '600',
  },

  // Result Card - Mobile
  resultCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resultInfo: {
    flex: 1,
  },
  resultLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  resultValue: {
    fontSize: 20,
    fontWeight: '700',
  },

  // Probability - Mobile
  probabilityContainer: {
    gap: 8,
  },
  probabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  probabilityLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  probabilityValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: COLORS.white,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },

  // Info Card - Mobile
  infoCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },

  // Disclaimer - Mobile
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 8,
    marginBottom: 20,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Actions - Mobile
  actionsContainer: {
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    gap: 8,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.gray100,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.8,
  },

  // Web styles - Full Width Dashboard
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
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
    marginBottom: SPACING.xl,
  },
  webBreadcrumbText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  webBreadcrumbCurrent: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },

  // Web Page Header
  webPageHeader: {
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
  },
  webTitleSection: {
    flex: 1,
  },
  webPageTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webPageSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
    maxWidth: 600,
  },

  // Web Main Content - Two Columns
  webMainContent: {
    flexDirection: 'row',
    gap: 32,
  },
  webResultColumn: {
    flex: 1,
    maxWidth: 480,
  },
  webInfoColumn: {
    flex: 1,
    maxWidth: 440,
    gap: SPACING.xl,
  },

  // Web Result Card
  webResultCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxxl,
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  webIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: SPACING.xxl,
  },
  webIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 4,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRiskLevelContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  webRiskLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  webRiskBadgeContainer: {
    alignItems: 'center',
  },
  webRiskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    gap: SPACING.sm,
  },
  webRiskBadgeText: {
    fontSize: 18,
    fontWeight: '700',
  },
  webProbabilityContainer: {
    gap: SPACING.md,
  },
  webProbabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  webProbabilityLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  webProbabilityValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  webProgressBarContainer: {
    height: 12,
    backgroundColor: COLORS.gray200,
    borderRadius: 6,
    overflow: 'hidden',
  },
  webProgressBarFill: {
    height: '100%',
    borderRadius: 6,
  },

  // Web Info Card
  webInfoCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  webInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  webInfoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  webInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webInfoText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },

  // Web Recommendations Card
  webRecommendationsCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  webRecommendationsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  webRecommendationsList: {
    gap: SPACING.md,
  },
  webRecommendationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  webRecommendationIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRecommendationText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Web Actions
  webActionsContainer: {
    gap: SPACING.md,
  },
  webPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: RADIUS.button,
    gap: 10,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
      cursor: 'pointer',
    } : {}),
  },
  webPrimaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  webSecondaryButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  webSecondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
      cursor: 'pointer',
    } : {}),
  },
  webSecondaryButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
