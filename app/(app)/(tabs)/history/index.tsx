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
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { TrendChart } from '@components/charts';
import {
  COLORS,
  SHADOWS,
  RADIUS,
  SPACING,
  ActionButton,
  InfoTip,
  EmptyState,
} from '@components/children';
import type {
  Child,
  ChildrenListResponse,
  EvaluationResult,
  EvaluationsListResponse,
  RiskLevel,
  Diagnosis,
} from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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

// Stats Card Component
interface StatsCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string | number;
  label: string;
  color?: string;
}

const StatsCard = memo(function StatsCard({ icon, value, label, color = COLORS.primary }: StatsCardProps) {
  return (
    <View style={styles.statsCard}>
      <View style={[styles.statsIconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[styles.statsValue, { color }]}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </View>
  );
});

// Web Evaluation Card Component
interface WebEvaluationCardProps {
  evaluation: EvaluationResult;
  childName: string;
  onPress: () => void;
  delay?: number;
}

const WebEvaluationCard = memo(function WebEvaluationCard({
  evaluation,
  childName,
  onPress,
  delay = 0,
}: WebEvaluationCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
    <Animated.View style={styles.webCardWrapper} entering={FadeInDown.delay(delay).duration(400)}>
      <Pressable
        style={[
          styles.webEvaluationCard,
          isHovered && styles.webEvaluationCardHover,
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
      >
        {/* Left - Risk Icon */}
        <View style={[styles.webEvalIconContainer, { backgroundColor: riskConfig.bgColor }]}>
          <Ionicons name={riskConfig.icon} size={28} color={riskConfig.color} />
        </View>

        {/* Center - Info */}
        <View style={styles.webEvalContent}>
          <Text style={styles.webEvalChildName}>{childName}</Text>
          <Text style={styles.webEvalDate}>{formatDateTime(evaluation.evaluated_at)}</Text>
          
          {/* Badges */}
          <View style={styles.webBadgesRow}>
            <View style={[styles.webBadge, { backgroundColor: riskConfig.bgColor }]}>
              <Ionicons name={riskConfig.icon} size={12} color={riskConfig.color} />
              <Text style={[styles.webBadgeText, { color: riskConfig.color }]}>{riskConfig.label}</Text>
            </View>
            <View style={[styles.webBadge, { backgroundColor: diagnosisConfig.bgColor }]}>
              <Text style={[styles.webBadgeText, { color: diagnosisConfig.color }]}>{diagnosisConfig.label}</Text>
            </View>
            <View style={[styles.webBadge, { backgroundColor: COLORS.primaryLight }]}>
              <Text style={[styles.webBadgeText, { color: COLORS.primary }]}>{evaluation.probability.toFixed(1)}%</Text>
            </View>
            {evaluation.is_simulation && (
              <View style={styles.webSimulationBadge}>
                <Ionicons name="flash" size={10} color="#8B5CF6" />
                <Text style={styles.webSimulationText}>Sim</Text>
              </View>
            )}
          </View>
        </View>

        {/* Right - Arrow */}
        <View style={[styles.webEvalArrow, isHovered && styles.webEvalArrowHover]}>
          <Ionicons name="arrow-forward" size={16} color={isHovered ? COLORS.white : COLORS.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
});

// Mobile Evaluation Card Component
interface EvaluationCardProps {
  evaluation: EvaluationResult;
  childName: string;
  onPress: () => void;
}

const EvaluationCard = memo(function EvaluationCard({
  evaluation,
  childName,
  onPress,
}: EvaluationCardProps) {
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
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
          <Ionicons name="flash" size={12} color="#8B5CF6" />
          <Text style={styles.simulationText}>Simulación</Text>
        </View>
      )}
    </Pressable>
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
          setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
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
    const total = filteredEvaluations.length;
    const highRisk = filteredEvaluations.filter(e => e.risk_level === 'high').length;
    const mediumRisk = filteredEvaluations.filter(e => e.risk_level === 'medium').length;
    const lowRisk = filteredEvaluations.filter(e => e.risk_level === 'low' || e.risk_level === 'very_low').length;
    return { total, highRisk, mediumRisk, lowRisk };
  }, [filteredEvaluations]);

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando historial...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <ActionButton 
          label="Reintentar" 
          onPress={() => fetchData()} 
          variant="secondary"
        />
      </View>
    );
  }

  // Web Layout - Full width dashboard
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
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
          {/* Breadcrumb if coming from child profile */}
          {childId && (
            <Animated.View entering={FadeIn.duration(300)}>
              <Pressable style={styles.webBreadcrumb} onPress={handleGoBack}>
                <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
                <Text style={styles.webBreadcrumbText}>Volver al perfil</Text>
              </Pressable>
            </Animated.View>
          )}

          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>Historial de Evaluaciones</Text>
              <Text style={styles.webSubtitle}>
                {selectedChildName
                  ? `Visualiza la evolución de ${selectedChildName}`
                  : 'Consulta todas las evaluaciones realizadas y su evolución en el tiempo'}
              </Text>
            </View>
            <ActionButton 
              label="Nueva Evaluación" 
              onPress={handleNewEvaluation} 
              icon="add"
            />
          </Animated.View>

          {evaluations.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <EmptyState
                icon="bar-chart-outline"
                title="No hay evaluaciones"
                subtitle="Realiza la primera evaluación para ver el historial aquí."
                actionLabel="Nueva Evaluación"
                onAction={handleNewEvaluation}
              />
            </View>
          ) : (
            <>
              {/* Stats Row */}
              <Animated.View style={styles.statsRow} entering={FadeInDown.delay(100).duration(400)}>
                <StatsCard 
                  icon="analytics" 
                  value={stats.total} 
                  label="Total evaluaciones" 
                />
                <StatsCard 
                  icon="checkmark-circle" 
                  value={stats.lowRisk} 
                  label="Riesgo Bajo" 
                  color={COLORS.success}
                />
                <StatsCard 
                  icon="alert-circle" 
                  value={stats.mediumRisk} 
                  label="Riesgo Medio" 
                  color={COLORS.warning}
                />
                <StatsCard 
                  icon="warning" 
                  value={stats.highRisk} 
                  label="Riesgo Alto" 
                  color={COLORS.danger}
                />
              </Animated.View>

              {/* Filter chips */}
              {children.length > 0 && (
                <Animated.View style={styles.filterSection} entering={FadeInDown.delay(150).duration(400)}>
                  <Text style={styles.filterLabel}>Filtrar por niño:</Text>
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

              {filteredEvaluations.length === 0 ? (
                <View style={styles.emptyStateContainer}>
                  <EmptyState
                    icon="bar-chart-outline"
                    title="No hay evaluaciones para este niño"
                    subtitle="Selecciona otro niño o realiza una nueva evaluación."
                    actionLabel="Nueva Evaluación"
                    onAction={handleNewEvaluation}
                  />
                </View>
              ) : (
                <>
                  {/* Trend Chart */}
                  {chartData.length >= 2 && (
                    <Animated.View style={styles.chartContainer} entering={FadeInDown.delay(200).duration(400)}>
                      <Text style={styles.chartTitle}>Tendencia de Probabilidad</Text>
                      <TrendChart data={chartData} height={200} />
                    </Animated.View>
                  )}

                  {/* Section Header */}
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      {selectedChildName ? `Evaluaciones de ${selectedChildName}` : 'Todas las Evaluaciones'}
                    </Text>
                    <Text style={styles.sectionCount}>
                      {filteredEvaluations.length} {filteredEvaluations.length === 1 ? 'evaluación' : 'evaluaciones'}
                    </Text>
                  </View>

                  {/* Evaluations Grid */}
                  <View style={styles.webEvaluationsGrid}>
                    {filteredEvaluations.map((item, index) => (
                      <WebEvaluationCard
                        key={item.id}
                        evaluation={item}
                        childName={childMap[item.child_id]?.name || 'Niño'}
                        onPress={() => handleEvaluationPress(item)}
                        delay={250 + index * 30}
                      />
                    ))}
                  </View>

                  {/* Info Tip */}
                  <InfoTip 
                    text="Toca una evaluación para ver más detalles, recomendaciones y el historial completo."
                    style={{ marginTop: SPACING.xxxl }}
                  />
                </>
              )}
            </>
          )}
        </ScrollView>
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
      <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
        {evaluations.length === 0 ? (
          <EmptyState
            icon="bar-chart-outline"
            title="No hay evaluaciones"
            subtitle="Realiza la primera evaluación para ver el historial aquí."
            actionLabel="Nueva Evaluación"
            onAction={handleNewEvaluation}
          />
        ) : (
          <>
            {/* Filter chips */}
            {children.length > 0 && (
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Filtrar por niño:</Text>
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
              </View>
            )}

            {filteredEvaluations.length === 0 ? (
              <EmptyState
                icon="bar-chart-outline"
                title="No hay evaluaciones para este niño"
                subtitle="Selecciona otro niño o realiza una nueva evaluación."
                actionLabel="Nueva Evaluación"
                onAction={handleNewEvaluation}
              />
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
                <View style={styles.mobileStatsContainer}>
                  <View style={styles.mobileStatItem}>
                    <Text style={styles.mobileStatValue}>{stats.total}</Text>
                    <Text style={styles.mobileStatLabel}>Total</Text>
                  </View>
                  <View style={styles.mobileStatDivider} />
                  <View style={styles.mobileStatItem}>
                    <Text style={[styles.mobileStatValue, { color: COLORS.success }]}>{stats.lowRisk}</Text>
                    <Text style={styles.mobileStatLabel}>Bajo</Text>
                  </View>
                  <View style={styles.mobileStatDivider} />
                  <View style={styles.mobileStatItem}>
                    <Text style={[styles.mobileStatValue, { color: COLORS.warning }]}>{stats.mediumRisk}</Text>
                    <Text style={styles.mobileStatLabel}>Medio</Text>
                  </View>
                  <View style={styles.mobileStatDivider} />
                  <View style={styles.mobileStatItem}>
                    <Text style={[styles.mobileStatValue, { color: COLORS.danger }]}>{stats.highRisk}</Text>
                    <Text style={styles.mobileStatLabel}>Alto</Text>
                  </View>
                </View>

                {/* Trend Chart */}
                {chartData.length >= 2 && (
                  <TrendChart data={chartData} height={180} />
                )}

                {/* Section Title */}
                <View style={styles.mobileSectionHeader}>
                  <Text style={styles.mobileSectionTitle}>
                    {selectedChildName ? `Evaluaciones de ${selectedChildName}` : 'Todas las Evaluaciones'}
                  </Text>
                  <Text style={styles.mobileSectionSubtitle}>
                    {filteredEvaluations.length} {filteredEvaluations.length === 1 ? 'evaluación' : 'evaluaciones'}
                  </Text>
                </View>

                {/* Evaluations list */}
                <View style={styles.evaluationsList}>
                  {filteredEvaluations.map((item) => (
                    <EvaluationCard
                      key={item.id}
                      evaluation={item}
                      childName={childMap[item.child_id]?.name || 'Niño'}
                      onPress={() => handleEvaluationPress(item)}
                    />
                  ))}
                </View>

                {/* Info Tip */}
                <View style={styles.infoTip}>
                  <Ionicons name="information-circle" size={18} color={COLORS.primary} />
                  <Text style={styles.infoTipText}>
                    Toca una evaluación para ver más detalles y recomendaciones.
                  </Text>
                </View>
              </ScrollView>
            )}
          </>
        )}
      </Animated.View>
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
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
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

  // Card - Mobile
  card: {
    flex: 1,
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: RADIUS.card,
    ...SHADOWS.lg,
    marginBottom: 16,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Mobile Stats
  mobileStatsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  mobileStatItem: {
    alignItems: 'center',
  },
  mobileStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  mobileStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  mobileStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.gray200,
  },

  // Mobile Section Header
  mobileSectionHeader: {
    marginBottom: SPACING.md,
  },
  mobileSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  mobileSectionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Filter Section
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
    borderRadius: RADIUS.full,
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

  // Evaluations List - Mobile
  evaluationsList: {
    gap: 12,
  },
  evaluationCard: {
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  evaluationCardPressed: {
    backgroundColor: COLORS.gray200,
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
    color: '#8B5CF6',
  },

  // Info Tip - Mobile
  infoTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 8,
    marginTop: SPACING.lg,
  },
  infoTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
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
    maxWidth: 500,
  },

  // Stats Row - Web
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: 32,
  },
  statsCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xxl,
    alignItems: 'center',
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  statsIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  statsValue: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Chart Container
  chartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    marginBottom: 32,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sectionCount: {
    fontSize: 14,
    color: COLORS.textMuted,
  },

  // Web Evaluations Grid
  webEvaluationsGrid: {
    gap: SPACING.lg,
  },
  webCardWrapper: {
    width: '100%',
  },
  webEvaluationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
      cursor: 'pointer',
    } : {}),
  },
  webEvaluationCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -2 }],
    ...SHADOWS.md,
  },
  webEvalIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xl,
  },
  webEvalContent: {
    flex: 1,
  },
  webEvalChildName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webEvalDate: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  webBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  webBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  webBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  webSimulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 3,
  },
  webSimulationText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8B5CF6',
  },
  webEvalArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.lg,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
    } : {}),
  },
  webEvalArrowHover: {
    backgroundColor: COLORS.primary,
  },

  // Empty State Container
  emptyStateContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 400,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
});
