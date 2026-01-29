import { useState, useEffect, useCallback, useMemo } from 'react';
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
import { Spinner, isWeb, useMedia } from 'tamagui';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import {
  COLORS,
  SHADOWS,
  RADIUS,
  SPACING,
  ActionButton,
  InfoTip,
} from '@components/children';
import type { Child, EvaluationResult, RiskLevel, Diagnosis } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const RISK_LEVEL_CONFIG: Record<RiskLevel, { 
  color: string; 
  bgColor: string; 
  label: string; 
  description: string;
  icon: keyof typeof Ionicons.glyphMap 
}> = {
  very_low: { 
    color: COLORS.success, 
    bgColor: COLORS.successLight, 
    label: 'Muy Bajo',
    description: 'Los indicadores están dentro de los rangos normales. Continúa con los hábitos saludables.',
    icon: 'checkmark-circle' 
  },
  low: { 
    color: COLORS.success, 
    bgColor: COLORS.successLight, 
    label: 'Bajo',
    description: 'Los indicadores sugieren bajo riesgo. Mantén una alimentación balanceada.',
    icon: 'checkmark-circle' 
  },
  medium: { 
    color: COLORS.warning, 
    bgColor: COLORS.warningLight, 
    label: 'Medio',
    description: 'Se recomienda seguimiento y consulta con un profesional de salud.',
    icon: 'alert-circle' 
  },
  high: { 
    color: COLORS.danger, 
    bgColor: COLORS.dangerLight, 
    label: 'Alto',
    description: 'Se recomienda consulta médica inmediata para evaluación adicional.',
    icon: 'warning' 
  },
};

const DIAGNOSIS_CONFIG: Record<Diagnosis, { color: string; bgColor: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  positive: { color: COLORS.danger, bgColor: COLORS.dangerLight, label: 'Positivo', icon: 'alert-circle' },
  negative: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Negativo', icon: 'checkmark-circle' },
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateShort(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Mini Evaluation Card for history list
interface MiniEvaluationCardProps {
  evaluation: EvaluationResult;
  onPress: () => void;
  isCurrentEvaluation: boolean;
}

function MiniEvaluationCard({ evaluation, onPress, isCurrentEvaluation }: MiniEvaluationCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.miniCard, 
        pressed && styles.miniCardPressed,
        isCurrentEvaluation && styles.miniCardCurrent,
        isHovered && !isCurrentEvaluation && styles.miniCardHover,
      ]}
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      disabled={isCurrentEvaluation}
    >
      <View style={styles.miniCardContent}>
        <View style={[styles.miniCardIcon, { backgroundColor: riskConfig.bgColor }]}>
          <Ionicons name={riskConfig.icon} size={16} color={riskConfig.color} />
        </View>
        <View style={styles.miniCardInfo}>
          <Text style={styles.miniCardDate}>{formatDateShort(evaluation.evaluated_at)}</Text>
          <View style={styles.miniBadgesRow}>
            <View style={[styles.miniBadge, { backgroundColor: riskConfig.bgColor }]}>
              <Text style={[styles.miniBadgeText, { color: riskConfig.color }]}>{riskConfig.label}</Text>
            </View>
            <View style={[styles.miniBadge, { backgroundColor: diagnosisConfig.bgColor }]}>
              <Text style={[styles.miniBadgeText, { color: diagnosisConfig.color }]}>{diagnosisConfig.label}</Text>
            </View>
          </View>
        </View>
        {isCurrentEvaluation ? (
          <View style={styles.currentBadge}>
            <Text style={styles.currentBadgeText}>Actual</Text>
          </View>
        ) : (
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        )}
      </View>
    </Pressable>
  );
}

export default function EvaluationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [child, setChild] = useState<Child | null>(null);
  const [previousEvaluations, setPreviousEvaluations] = useState<EvaluationResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuthStore();
  const media = useMedia();

  // Animations
  const contentOpacity = useSharedValue(0);
  const progressWidth = useSharedValue(0);

  const contentAnimStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const progressAnimStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  const fetchData = useCallback(async () => {
    if (!id) {
      setError('ID de evaluación no proporcionado');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch evaluation details
      const evalResponse = await fetch(`${API_BASE_URL}/api/v1/evaluations/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!evalResponse.ok) {
        if (evalResponse.status === 404) {
          setError('Evaluación no encontrada');
          setIsLoading(false);
          return;
        }
        throw new Error('Error al cargar la evaluación');
      }

      const evalData: EvaluationResult = await evalResponse.json();
      setEvaluation(evalData);

      // Start animations
      contentOpacity.value = withDelay(100, withTiming(1, { duration: 400 }));
      progressWidth.value = withDelay(400, withTiming(Math.min(evalData.probability, 100), { 
        duration: 800, 
        easing: Easing.out(Easing.ease) 
      }));

      // Fetch child info
      const childResponse = await fetch(`${API_BASE_URL}/api/v1/children/${evalData.child_id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (childResponse.ok) {
        const childData: Child = await childResponse.json();
        setChild(childData);
      }

      // Fetch other evaluations for same child
      const historyResponse = await fetch(
        `${API_BASE_URL}/api/v1/evaluations?child_id=${evalData.child_id}&limit=10`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        // Sort by date descending
        const sorted = historyData.evaluations
          .sort((a: EvaluationResult, b: EvaluationResult) => 
            new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
          );
        setPreviousEvaluations(sorted);
      }
    } catch {
      setError('No se pudo cargar la evaluación. Intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  }, [id, token, contentOpacity, progressWidth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleGoToHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  const handleNewEvaluation = useCallback(() => {
    if (child) {
      router.push({
        pathname: '/(app)/(tabs)/evaluations/capture',
        params: { childId: child.id },
      });
    } else {
      router.push('/(app)/(tabs)/evaluations/select-child');
    }
  }, [child]);

  const handlePreviousEvaluation = useCallback((evalId: string) => {
    router.push({
      pathname: '/(app)/(tabs)/history/[id]',
      params: { id: evalId },
    });
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando evaluación...</Text>
      </View>
    );
  }

  // Error state
  if (error || !evaluation) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorTitle}>Error</Text>
        <Text style={styles.errorText}>{error || 'Evaluación no encontrada'}</Text>
        <ActionButton label="Volver" onPress={handleBack} variant="secondary" />
      </View>
    );
  }

  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  // Web Layout - Full width dashboard with two columns
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Breadcrumb */}
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable style={styles.webBreadcrumb} onPress={handleGoToHistory}>
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webBreadcrumbText}>Historial</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
              <Text style={styles.webBreadcrumbCurrent}>Detalle de evaluación</Text>
            </Pressable>
          </Animated.View>

          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>Detalle de Evaluación</Text>
              <Text style={styles.webSubtitle}>
                {child?.name || 'Niño'} · {formatDate(evaluation.evaluated_at)}
              </Text>
            </View>
            <ActionButton 
              label="Nueva Evaluación" 
              onPress={handleNewEvaluation} 
              icon="camera"
            />
          </Animated.View>

          {/* Main Content - Two Columns */}
          <View style={styles.webMainContent}>
            {/* Left Column - Result */}
            <Animated.View style={[styles.webResultColumn, contentAnimStyle]} entering={FadeInDown.delay(100).duration(400)}>
              <View style={styles.webResultCard}>
                {/* Icon */}
                <View style={[styles.webIconContainer, { backgroundColor: riskConfig.bgColor }]}>
                  <View style={[styles.webIconCircle, { borderColor: riskConfig.color }]}>
                    <Ionicons name={riskConfig.icon} size={48} color={riskConfig.color} />
                  </View>
                </View>

                {/* Simulation badge */}
                {evaluation.is_simulation && (
                  <View style={styles.simulationBadge}>
                    <Ionicons name="flash" size={14} color="#8B5CF6" />
                    <Text style={styles.simulationText}>Modo Simulación</Text>
                  </View>
                )}

                {/* Risk Level */}
                <View style={styles.webRiskLevelContainer}>
                  <Text style={styles.webRiskLabel}>NIVEL DE RIESGO</Text>
                  <View style={[styles.webRiskBadge, { backgroundColor: riskConfig.bgColor }]}>
                    <Ionicons name={riskConfig.icon} size={20} color={riskConfig.color} />
                    <Text style={[styles.webRiskBadgeText, { color: riskConfig.color }]}>
                      {riskConfig.label}
                    </Text>
                  </View>
                </View>

                {/* Probability */}
                <View style={styles.webProbabilityContainer}>
                  <View style={styles.webProbabilityHeader}>
                    <Text style={styles.webProbabilityLabel}>Probabilidad de anemia</Text>
                    <Text style={[styles.webProbabilityValue, { color: riskConfig.color }]}>
                      {evaluation.probability.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={styles.webProgressBarContainer}>
                    <Animated.View 
                      style={[
                        styles.webProgressBarFill, 
                        { backgroundColor: riskConfig.color },
                        progressAnimStyle
                      ]} 
                    />
                  </View>
                </View>

                {/* Diagnosis Badge */}
                <View style={styles.webDiagnosisBadge}>
                  <View style={[styles.badge, { backgroundColor: diagnosisConfig.bgColor }]}>
                    <Ionicons name={diagnosisConfig.icon} size={16} color={diagnosisConfig.color} />
                    <Text style={[styles.badgeText, { color: diagnosisConfig.color }]}>
                      Diagnóstico: {diagnosisConfig.label}
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Right Column - Info & History */}
            <Animated.View style={styles.webInfoColumn} entering={FadeInDown.delay(200).duration(400)}>
              {/* Recommendations Card */}
              <View style={styles.webInfoCard}>
                <View style={styles.webInfoHeader}>
                  <View style={styles.webInfoIconContainer}>
                    <Ionicons name="bulb" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webInfoTitle}>Recomendaciones</Text>
                </View>
                <Text style={styles.webInfoText}>{riskConfig.description}</Text>
                
                {/* Tips */}
                <View style={styles.webTipsList}>
                  <View style={styles.webTipItem}>
                    <View style={[styles.webTipIcon, { backgroundColor: '#D1FAE5' }]}>
                      <Ionicons name="nutrition" size={14} color="#10B981" />
                    </View>
                    <Text style={styles.webTipText}>Incluye alimentos ricos en hierro</Text>
                  </View>
                  <View style={styles.webTipItem}>
                    <View style={[styles.webTipIcon, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="sunny" size={14} color="#F59E0B" />
                    </View>
                    <Text style={styles.webTipText}>Consume vitamina C para mejor absorción</Text>
                  </View>
                  <View style={styles.webTipItem}>
                    <View style={[styles.webTipIcon, { backgroundColor: '#DBEAFE' }]}>
                      <Ionicons name="calendar" size={14} color="#3B82F6" />
                    </View>
                    <Text style={styles.webTipText}>Realiza evaluaciones periódicas</Text>
                  </View>
                </View>
              </View>

              {/* History Card */}
              {previousEvaluations.length > 0 && (
                <View style={styles.webHistoryCard}>
                  <View style={styles.webHistoryHeader}>
                    <Ionicons name="time" size={20} color={COLORS.textPrimary} />
                    <Text style={styles.webHistoryTitle}>Historial de {child?.name || 'este niño'}</Text>
                  </View>
                  <View style={styles.webHistoryList}>
                    {previousEvaluations.slice(0, 5).map((prevEval) => (
                      <MiniEvaluationCard
                        key={prevEval.id}
                        evaluation={prevEval}
                        onPress={() => handlePreviousEvaluation(prevEval.id)}
                        isCurrentEvaluation={prevEval.id === evaluation.id}
                      />
                    ))}
                  </View>
                  {previousEvaluations.length > 5 && (
                    <Pressable style={styles.webSeeAllButton} onPress={handleGoToHistory}>
                      <Text style={styles.webSeeAllText}>Ver todas las evaluaciones</Text>
                      <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                    </Pressable>
                  )}
                </View>
              )}

              {/* Disclaimer */}
              <InfoTip 
                text="Este resultado es una evaluación preventiva y NO constituye un diagnóstico médico. Consulta siempre con un profesional de salud."
              />
            </Animated.View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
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
          <Animated.View style={contentAnimStyle}>
            {/* Child info */}
            <View style={styles.childInfoSection}>
              <View style={styles.childIconContainer}>
                <Ionicons name="person" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.childInfoText}>
                <Text style={styles.childName}>{child?.name || 'Niño'}</Text>
                <Text style={styles.evaluationDate}>{formatDate(evaluation.evaluated_at)}</Text>
              </View>
            </View>

            {/* Result card */}
            <View style={[styles.resultCard, { borderLeftColor: riskConfig.color }]}>
              <View style={styles.resultHeader}>
                <View style={[styles.resultIconContainer, { backgroundColor: riskConfig.color }]}>
                  <Ionicons name={riskConfig.icon} size={28} color={COLORS.white} />
                </View>
                <View style={styles.resultInfo}>
                  <Text style={styles.resultLabel}>NIVEL DE RIESGO</Text>
                  <Text style={[styles.resultValue, { color: riskConfig.color }]}>{riskConfig.label}</Text>
                </View>
                <Text style={[styles.probabilityBig, { color: riskConfig.color }]}>
                  {evaluation.probability.toFixed(1)}%
                </Text>
              </View>

              {/* Progress bar */}
              <View style={styles.progressSection}>
                <Text style={styles.progressLabel}>Probabilidad de anemia</Text>
                <View style={styles.progressBarContainer}>
                  <Animated.View 
                    style={[
                      styles.progressBarFill, 
                      { backgroundColor: riskConfig.color },
                      progressAnimStyle
                    ]} 
                  />
                </View>
              </View>

              {/* Badges */}
              <View style={styles.badgesRow}>
                <View style={[styles.badge, { backgroundColor: diagnosisConfig.bgColor }]}>
                  <Ionicons name={diagnosisConfig.icon} size={14} color={diagnosisConfig.color} />
                  <Text style={[styles.badgeText, { color: diagnosisConfig.color }]}>
                    Diagnóstico: {diagnosisConfig.label}
                  </Text>
                </View>
                {evaluation.is_simulation && (
                  <View style={styles.simulationBadgeMobile}>
                    <Ionicons name="flash" size={14} color="#8B5CF6" />
                    <Text style={styles.simulationTextMobile}>Simulación</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Recommendations */}
            <View style={styles.infoCard}>
              <View style={styles.infoHeader}>
                <Ionicons name="bulb" size={20} color={COLORS.primary} />
                <Text style={styles.infoTitle}>Recomendaciones</Text>
              </View>
              <Text style={styles.infoText}>{riskConfig.description}</Text>
            </View>

            {/* Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <Ionicons name="information-circle" size={18} color={COLORS.primary} />
              <Text style={styles.disclaimerText}>
                Este resultado es una evaluación preventiva y NO constituye un diagnóstico médico.
              </Text>
            </View>

            {/* Previous evaluations */}
            {previousEvaluations.length > 0 && (
              <View style={styles.previousSection}>
                <View style={styles.previousHeader}>
                  <Ionicons name="time" size={20} color={COLORS.textPrimary} />
                  <Text style={styles.previousTitle}>Historial de {child?.name || 'este niño'}</Text>
                </View>
                <View style={styles.previousList}>
                  {previousEvaluations.slice(0, 5).map((prevEval) => (
                    <MiniEvaluationCard
                      key={prevEval.id}
                      evaluation={prevEval}
                      onPress={() => handlePreviousEvaluation(prevEval.id)}
                      isCurrentEvaluation={prevEval.id === evaluation.id}
                    />
                  ))}
                </View>
              </View>
            )}

            {/* New evaluation button */}
            <Pressable 
              style={({ pressed }) => [styles.newEvaluationButton, pressed && styles.buttonPressed]}
              onPress={handleNewEvaluation}
            >
              <Ionicons name="camera" size={20} color={COLORS.white} />
              <Text style={styles.newEvaluationButtonText}>Nueva Evaluación</Text>
            </Pressable>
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
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xxl,
    gap: SPACING.lg,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.danger,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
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
    width: 160,
    height: 60,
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
    padding: SPACING.xl,
    ...SHADOWS.lg,
  },

  // Child Info Section
  childInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xl,
    gap: SPACING.md,
  },
  childIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childInfoText: {
    flex: 1,
  },
  childName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  evaluationDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Result Card - Mobile
  resultCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderLeftWidth: 4,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  resultIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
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
    fontSize: 22,
    fontWeight: '700',
  },
  probabilityBig: {
    fontSize: 24,
    fontWeight: '700',
  },
  progressSection: {
    marginBottom: SPACING.lg,
  },
  progressLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: COLORS.white,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  simulationBadgeMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  simulationTextMobile: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
  },

  // Info Card - Mobile
  infoCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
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
    marginBottom: SPACING.xl,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Previous Section - Mobile
  previousSection: {
    marginBottom: SPACING.xl,
  },
  previousHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  previousTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  previousList: {
    gap: 8,
  },

  // Mini Card
  miniCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  miniCardPressed: {
    opacity: 0.7,
  },
  miniCardCurrent: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  miniCardHover: {
    backgroundColor: COLORS.gray200,
  },
  miniCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniCardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  miniCardInfo: {
    flex: 1,
  },
  miniCardDate: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  miniBadgesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  miniBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  currentBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  currentBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.white,
  },

  // New Evaluation Button - Mobile
  newEvaluationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    gap: 8,
  },
  buttonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  newEvaluationButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },

  // Web Layout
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
  },
  webTitleSection: {
    flex: 1,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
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
    marginBottom: SPACING.xl,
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
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    marginBottom: SPACING.xl,
  },
  simulationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8B5CF6',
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
    marginBottom: SPACING.xl,
  },
  webProbabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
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
  webDiagnosisBadge: {
    alignItems: 'center',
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
    marginBottom: SPACING.lg,
  },
  webTipsList: {
    gap: SPACING.md,
  },
  webTipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  webTipIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Web History Card
  webHistoryCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  webHistoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  webHistoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webHistoryList: {
    gap: SPACING.sm,
  },
  webSeeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    marginTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
  },
  webSeeAllText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.primary,
  },
});
