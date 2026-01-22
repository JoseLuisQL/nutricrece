import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  Pressable,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { isWeb, useMedia } from 'tamagui';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import type { Child, EvaluationResult, RiskLevel, Diagnosis } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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
    description: 'Los indicadores estan dentro de los rangos normales. Continua con los habitos saludables.',
    icon: 'checkmark-circle' 
  },
  low: { 
    color: COLORS.success, 
    bgColor: COLORS.successLight, 
    label: 'Bajo',
    description: 'Los indicadores sugieren bajo riesgo. Mantiene una alimentacion balanceada.',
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
    description: 'Se recomienda consulta medica inmediata para evaluacion adicional.',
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

interface MiniEvaluationCardProps {
  evaluation: EvaluationResult;
  onPress: () => void;
  isCurrentEvaluation: boolean;
}

function MiniEvaluationCard({ evaluation, onPress, isCurrentEvaluation }: MiniEvaluationCardProps) {
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.miniCard, 
        pressed && styles.miniCardPressed,
        isCurrentEvaluation && styles.miniCardCurrent
      ]}
      onPress={onPress}
      disabled={isCurrentEvaluation}
    >
      <View style={styles.miniCardContent}>
        <View style={styles.miniCardLeft}>
          <Text style={styles.miniCardDate}>{formatDateShort(evaluation.evaluated_at)}</Text>
          <View style={styles.miniBadgesRow}>
            <View style={[styles.miniBadge, { backgroundColor: riskConfig.bgColor }]}>
              <Ionicons name={riskConfig.icon} size={12} color={riskConfig.color} />
              <Text style={[styles.miniBadgeText, { color: riskConfig.color }]}>{riskConfig.label}</Text>
            </View>
            <View style={[styles.miniBadge, { backgroundColor: diagnosisConfig.bgColor }]}>
              <Text style={[styles.miniBadgeText, { color: diagnosisConfig.color }]}>{diagnosisConfig.label}</Text>
            </View>
          </View>
        </View>
        {!isCurrentEvaluation && (
          <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
        )}
        {isCurrentEvaluation && (
          <View style={styles.currentBadge}>
            <Text style={styles.currentBadgeText}>Actual</Text>
          </View>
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
      setError('ID de evaluacion no proporcionado');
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
          setError('Evaluacion no encontrada');
          setIsLoading(false);
          return;
        }
        throw new Error('Error al cargar la evaluacion');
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
        // Sort by date descending and exclude current
        const sorted = historyData.evaluations
          .sort((a: EvaluationResult, b: EvaluationResult) => 
            new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
          );
        setPreviousEvaluations(sorted);
      }
    } catch {
      setError('No se pudo cargar la evaluacion. Intenta de nuevo.');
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
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando evaluacion...</Text>
      </View>
    );
  }

  // Error state
  if (error || !evaluation) {
    return (
      <View style={styles.errorContainer}>
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorTitle}>Error</Text>
        <Text style={styles.errorText}>{error || 'Evaluacion no encontrada'}</Text>
        <Pressable style={styles.retryButton} onPress={handleBack}>
          <Text style={styles.retryButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  const renderContent = () => (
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
              Diagnostico: {diagnosisConfig.label}
            </Text>
          </View>
          {evaluation.is_simulation && (
            <View style={styles.simulationBadge}>
              <Ionicons name="flash" size={14} color={COLORS.purple} />
              <Text style={styles.simulationText}>Simulacion</Text>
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
          Este resultado es una evaluacion preventiva y NO constituye un diagnostico medico.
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
        <Text style={styles.newEvaluationButtonText}>Nueva Evaluacion</Text>
      </Pressable>
    </Animated.View>
  );

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            <Pressable style={styles.webBackButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
              <Text style={styles.webBackText}>Volver al historial</Text>
            </Pressable>
            {renderContent()}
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
          {renderContent()}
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
    width: 160,
    height: 60,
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
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    padding: 32,
    gap: 16,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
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
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  childInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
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
  resultCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    fontSize: 22,
    fontWeight: '700',
  },
  probabilityBig: {
    fontSize: 24,
    fontWeight: '700',
  },
  progressSection: {
    marginBottom: 16,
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
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  simulationText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.purple,
  },
  infoCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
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
  previousSection: {
    marginBottom: 20,
  },
  previousHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  previousTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  previousList: {
    gap: 8,
  },
  miniCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 12,
  },
  miniCardPressed: {
    opacity: 0.7,
  },
  miniCardCurrent: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  miniCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniCardLeft: {
    flex: 1,
  },
  miniCardDate: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  miniBadgesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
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
  newEvaluationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 28,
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
    padding: 32,
    width: '100%',
    maxWidth: 560,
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
});
