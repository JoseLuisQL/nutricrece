import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  RefreshControl,
  Pressable,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  Layout,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { TrendChart } from '@components/charts';
import type {
  Child,
  ChildrenListResponse,
  EvaluationResult,
  EvaluationsListResponse,
  RiskLevel,
  Diagnosis,
} from '@/types';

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
  border: '#E5E7EB',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  purple: '#8B5CF6',
};

const RISK_LEVEL_CONFIG: Record<RiskLevel, { color: string; bgColor: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  very_low: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Muy Bajo', icon: 'checkmark-circle' },
  low: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Bajo', icon: 'checkmark-circle' },
  medium: { color: COLORS.warning, bgColor: COLORS.warningLight, label: 'Medio', icon: 'alert-circle' },
  high: { color: COLORS.danger, bgColor: COLORS.dangerLight, label: 'Alto', icon: 'warning' },
};

const DIAGNOSIS_CONFIG: Record<Diagnosis, { color: string; bgColor: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  positive: { color: COLORS.danger, bgColor: COLORS.dangerLight, label: 'Positivo', icon: 'alert-circle' },
  negative: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Negativo', icon: 'checkmark-circle' },
};

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Evaluation Card Component
interface EvaluationCardProps {
  evaluation: EvaluationResult;
  childName: string;
  onPress: () => void;
  delay?: number;
}

const EvaluationCard = memo(function EvaluationCard({
  evaluation,
  childName,
  onPress,
  delay = 0
}: EvaluationCardProps) {
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(400)}
      layout={Layout.springify()}
    >
      <Pressable
        style={({ pressed }) => [styles.evaluationCard, pressed && styles.evaluationCardPressed]}
        onPress={onPress}
      >
        <View style={styles.evaluationHeader}>
          <View style={[styles.evaluationBadge, { backgroundColor: riskConfig.bgColor }]}>
            <Ionicons name={riskConfig.icon} size={20} color={riskConfig.color} />
          </View>
          <View style={styles.evaluationInfo}>
            <Text style={styles.childName}>{childName}</Text>
            <Text style={styles.evaluationDate}>{formatDateTime(evaluation.evaluated_at)}</Text>
          </View>
          <View style={styles.evaluationArrow}>
            <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
          </View>
        </View>

        <View style={styles.badgesContainer}>
          <View style={[styles.badge, { backgroundColor: riskConfig.bgColor }]}>
            <Ionicons name={riskConfig.icon} size={14} color={riskConfig.color} />
            <Text style={[styles.badgeText, { color: riskConfig.color }]}>Riesgo: {riskConfig.label}</Text>
          </View>

          <View style={[styles.badge, { backgroundColor: diagnosisConfig.bgColor }]}>
            <Ionicons name={diagnosisConfig.icon} size={14} color={diagnosisConfig.color} />
            <Text style={[styles.badgeText, { color: diagnosisConfig.color }]}>{diagnosisConfig.label}</Text>
          </View>

          <View style={styles.probabilityBadge}>
            <Text style={styles.probabilityText}>{evaluation.probability.toFixed(1)}%</Text>
          </View>
        </View>

        {evaluation.is_simulation && (
          <View style={styles.simulationBadge}>
            <Ionicons name="flash" size={12} color={COLORS.purple} />
            <Text style={styles.simulationText}>Simulacion</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
});

// Filter Chip Component
interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

const FilterChip = memo(function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.filterChip,
        selected && styles.filterChipSelected,
        pressed && styles.filterChipPressed
      ]}
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
});

// Empty State Component
function EmptyState({ hasFilter, onNewEvaluation }: { hasFilter: boolean; onNewEvaluation: () => void }) {
  return (
    <Animated.View
      style={styles.emptyState}
      entering={FadeIn.duration(400)}
    >
      <View style={styles.emptyIconContainer}>
        <Ionicons name="bar-chart-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>
        {hasFilter ? 'No hay evaluaciones para este nino' : 'No hay evaluaciones'}
      </Text>
      <Text style={styles.emptyDescription}>
        {hasFilter
          ? 'Selecciona otro nino o realiza una nueva evaluacion.'
          : 'Realiza la primera evaluacion para ver el historial aqui.'}
      </Text>
      <Pressable
        style={({ pressed }) => [styles.newEvaluationButton, pressed && styles.newEvaluationButtonPressed]}
        onPress={onNewEvaluation}
      >
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.newEvaluationButtonText}>Nueva Evaluacion</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const { childId } = useLocalSearchParams<{ childId?: string }>();
  const [evaluations, setEvaluations] = useState<EvaluationResult[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(childId || null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuthStore();
  const media = useMedia();

  // Update selected child when childId param changes
  useEffect(() => {
    if (childId) {
      setSelectedChildId(childId);
    }
  }, [childId]);

  const childMap = useMemo(() => {
    const map: Record<string, Child> = {};
    children.forEach((child) => {
      map[child.id] = child;
    });
    return map;
  }, [children]);

  const filteredEvaluations = useMemo(() => {
    if (!selectedChildId) {
      return evaluations;
    }
    return evaluations.filter((e) => e.child_id === selectedChildId);
  }, [evaluations, selectedChildId]);

  // Prepare chart data
  const chartData = useMemo(() => {
    return filteredEvaluations
      .map((e) => ({
        date: e.evaluated_at,
        value: e.probability,
        riskLevel: e.risk_level,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredEvaluations]);

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [childrenResponse, evaluationsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/v1/children`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        fetch(`${API_BASE_URL}/api/v1/evaluations?limit=100`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      ]);

      if (!childrenResponse.ok || !evaluationsResponse.ok) {
        if (childrenResponse.status === 401 || evaluationsResponse.status === 401) {
          setError('Tu sesion ha expirado. Por favor, inicia sesion nuevamente.');
          return;
        }
        throw new Error('Error al cargar los datos');
      }

      const childrenData: ChildrenListResponse = await childrenResponse.json();
      const evaluationsData: EvaluationsListResponse = await evaluationsResponse.json();

      setChildren(childrenData.children);
      // Sort evaluations by date descending
      const sorted = [...evaluationsData.evaluations].sort(
        (a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
      );
      setEvaluations(sorted);
    } catch {
      setError('No se pudo cargar el historial. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchData(false);
  }, [fetchData]);

  const handleEvaluationPress = useCallback((evaluation: EvaluationResult) => {
    router.push({
      pathname: '/(app)/(tabs)/history/[id]',
      params: { id: evaluation.id },
    });
  }, []);

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  // Get selected child name
  const selectedChildName = useMemo(() => {
    if (selectedChildId && childMap[selectedChildId]) {
      return childMap[selectedChildId].name;
    }
    return null;
  }, [selectedChildId, childMap]);

  // Stats summary
  const stats = useMemo(() => {
    if (filteredEvaluations.length === 0) return null;

    const highRisk = filteredEvaluations.filter(e => e.risk_level === 'high').length;
    const mediumRisk = filteredEvaluations.filter(e => e.risk_level === 'medium').length;
    const lowRisk = filteredEvaluations.filter(e => e.risk_level === 'low' || e.risk_level === 'very_low').length;

    return { total: filteredEvaluations.length, highRisk, mediumRisk, lowRisk };
  }, [filteredEvaluations]);

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <Spinner size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando historial...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
          </View>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
            onPress={() => fetchData()}
          >
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      );
    }

    if (evaluations.length === 0) {
      return <EmptyState hasFilter={false} onNewEvaluation={handleNewEvaluation} />;
    }

    return (
      <>
        {/* Filter chips */}
        {children.length > 0 && (
          <Animated.View
            style={styles.filterSection}
            entering={FadeIn.duration(300)}
          >
            <Text style={styles.filterLabel}>Filtrar por nino:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChipsContainer}>
                <FilterChip
                  label="Todos"
                  selected={selectedChildId === null}
                  onPress={() => setSelectedChildId(null)}
                />
                {children.map((child) => (
                  <FilterChip
                    key={child.id}
                    label={child.name}
                    selected={selectedChildId === child.id}
                    onPress={() => setSelectedChildId(child.id)}
                  />
                ))}
              </View>
            </ScrollView>
          </Animated.View>
        )}

        {/* Content when filtered */}
        {filteredEvaluations.length === 0 ? (
          <EmptyState hasFilter={selectedChildId !== null} onNewEvaluation={handleNewEvaluation} />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
          >
            {/* Stats Summary */}
            {stats && (
              <Animated.View
                style={styles.statsContainer}
                entering={FadeInDown.delay(100).duration(400)}
              >
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{stats.total}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: COLORS.success }]}>{stats.lowRisk}</Text>
                  <Text style={styles.statLabel}>Bajo</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: COLORS.warning }]}>{stats.mediumRisk}</Text>
                  <Text style={styles.statLabel}>Medio</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: COLORS.danger }]}>{stats.highRisk}</Text>
                  <Text style={styles.statLabel}>Alto</Text>
                </View>
              </Animated.View>
            )}

            {/* Trend Chart */}
            {chartData.length >= 2 && (
              <Animated.View entering={FadeInDown.delay(200).duration(400)}>
                <TrendChart data={chartData} height={180} />
              </Animated.View>
            )}

            {/* Section Title */}
            <Animated.View
              style={styles.sectionHeader}
              entering={FadeInDown.delay(300).duration(400)}
            >
              <Text style={styles.sectionTitle}>
                {selectedChildName ? `Evaluaciones de ${selectedChildName}` : 'Todas las Evaluaciones'}
              </Text>
              <Text style={styles.sectionSubtitle}>
                {filteredEvaluations.length} {filteredEvaluations.length === 1 ? 'evaluacion' : 'evaluaciones'}
              </Text>
            </Animated.View>

            {/* Evaluations list */}
            <View style={styles.evaluationsList}>
              {filteredEvaluations.map((item, index) => (
                <EvaluationCard
                  key={item.id}
                  evaluation={item}
                  childName={childMap[item.child_id]?.name || 'Nino'}
                  onPress={() => handleEvaluationPress(item)}
                  delay={400 + index * 80}
                />
              ))}
            </View>

            {/* Info Tip */}
            <Animated.View
              style={styles.infoTip}
              entering={FadeIn.delay(600).duration(400)}
            >
              <Ionicons name="information-circle" size={18} color={COLORS.primary} />
              <Text style={styles.infoTipText}>
                Toca una evaluacion para ver mas detalles y recomendaciones.
              </Text>
            </Animated.View>
          </ScrollView>
        )}
      </>
    );
  };

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
          {/* Back button when coming from child detail */}
          {childId && (
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
              <Text style={styles.webBackText}>Volver al perfil</Text>
            </Pressable>
          )}

          <Text style={styles.webTitle}>Historial de Evaluaciones</Text>
          <Text style={styles.webSubtitle}>
            {selectedChildName
              ? `Visualiza la evolucion de ${selectedChildName}`
              : 'Consulta todas las evaluaciones realizadas'}
          </Text>
          {renderContent()}
        </Animated.View>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      {/* Curved Header */}
      <View style={styles.header}>
        {childId && (
          <Pressable style={styles.backButton} onPress={handleGoBack}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
        )}
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.headerTitle}>
          {selectedChildName ? `Historial de ${selectedChildName}` : 'Historial de Evaluaciones'}
        </Text>
      </View>

      {/* Floating Card */}
      <Animated.View
        style={styles.card}
        entering={FadeIn.duration(400)}
      >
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
  backButton: {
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
    width: 140,
    height: 50,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
    textAlign: 'center',
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 16,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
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
  retryButtonPressed: {
    backgroundColor: COLORS.primaryLight,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  filterSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  filterLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  filterChipsContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
  },
  filterChipPressed: {
    opacity: 0.8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  filterChipTextSelected: {
    color: COLORS.white,
  },

  // Stats
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.border,
  },

  // Section Header
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Evaluations List
  evaluationsList: {
    gap: 12,
  },
  evaluationCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
  },
  evaluationCardPressed: {
    backgroundColor: COLORS.border,
  },
  evaluationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  evaluationBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  evaluationInfo: {
    flex: 1,
  },
  childName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  evaluationDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  evaluationArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  probabilityBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  probabilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  simulationText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.purple,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  newEvaluationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    marginTop: 8,
  },
  newEvaluationButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  newEvaluationButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Info Tip
  infoTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 16,
  },
  infoTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Web styles
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    padding: 32,
  },
  webCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  webBackText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
  webTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
});
