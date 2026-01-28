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
} from 'react-native-reanimated';
import type { Diagnosis, RiskLevel } from '@/types';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  purple: '#8B5CF6',
};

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

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  // Web Layout - Enhanced centered card
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {/* Back button */}
            <Pressable style={styles.webBackButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
              <Text style={styles.webBackText}>Volver</Text>
            </Pressable>

            {/* Success icon - Animated */}
            <Animated.View style={[styles.webIconContainer, { backgroundColor: config.bgColor }, iconAnimStyle]}>
              <View style={[styles.webIconCircle, { borderColor: config.color }]}>
                <Ionicons name={config.icon} size={56} color={config.color} />
              </View>
            </Animated.View>

            <Animated.View style={contentAnimStyle}>
              {/* Title */}
              <Text style={styles.webTitle}>
                {riskLevel === 'high' || riskLevel === 'medium' 
                  ? 'Resultado de la evaluación' 
                  : 'Imagen guardada exitosamente!'}
              </Text>

              {/* Description */}
              <Text style={styles.webDescription}>
                {config.description}
              </Text>

              {/* Simulation badge */}
              {isSimulation && (
                <View style={styles.webSimulationBadge}>
                  <Ionicons name="flash" size={14} color={COLORS.purple} />
                  <Text style={styles.simulationText}>Modo Simulacion</Text>
                </View>
              )}

              {/* Result card */}
              <View style={[styles.webResultCard, { borderLeftColor: config.color }]}>
                <View style={styles.webResultHeader}>
                  <View style={[styles.webResultIconContainer, { backgroundColor: config.color }]}>
                    <Ionicons name={config.icon} size={24} color={COLORS.white} />
                  </View>
                  <View style={styles.resultInfo}>
                    <Text style={styles.resultLabel}>NIVEL DE RIESGO</Text>
                    <Text style={[styles.webResultValue, { color: config.color }]}>{config.label}</Text>
                  </View>
                  <Text style={[styles.webProbabilityBig, { color: config.color }]}>{probability.toFixed(1)}%</Text>
                </View>

                {/* Probability bar */}
                <View style={styles.webProbabilityContainer}>
                  <Text style={styles.probabilityLabel}>Probabilidad de anemia</Text>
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
              </View>

              {/* Info card */}
              <View style={styles.webInfoCard}>
                <View style={styles.webInfoHeader}>
                  <Ionicons name="bulb" size={20} color={COLORS.primary} />
                  <Text style={styles.webInfoTitle}>¿Qué sigue?</Text>
                </View>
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
              <View style={styles.webActionsContainer}>
                <Pressable 
                  style={({ pressed }) => [styles.webPrimaryButton, pressed && styles.primaryButtonPressed]} 
                  onPress={handleNewCapture}
                >
                  <Ionicons name="camera" size={20} color={COLORS.white} />
                  <Text style={styles.primaryButtonText}>Nueva captura</Text>
                </Pressable>

                <Pressable 
                  style={({ pressed }) => [styles.webSecondaryButton, pressed && styles.secondaryButtonPressed]} 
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
                <Ionicons name="flash" size={14} color={COLORS.purple} />
                <Text style={styles.simulationText}>Modo Simulacion</Text>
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
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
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
    color: COLORS.purple,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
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
  infoCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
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
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 20,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  actionsContainer: {
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 28,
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
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  secondaryButtonText: {
    color: COLORS.primary,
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
    minHeight: '100%',
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 40,
    width: '100%',
    maxWidth: 520,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  webBackText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
  webIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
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
  webTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  webDescription: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  webSimulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    marginBottom: 24,
  },
  webResultCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
  },
  webResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  webResultIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  webResultValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  webProbabilityBig: {
    fontSize: 28,
    fontWeight: '700',
  },
  webProbabilityContainer: {
    gap: 10,
  },
  webProgressBarContainer: {
    height: 10,
    backgroundColor: COLORS.white,
    borderRadius: 5,
    overflow: 'hidden',
  },
  webProgressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  webInfoCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  webInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  webInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webActionsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  webPrimaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 28,
    gap: 8,
  },
  webSecondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
});
