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
import { appFetch } from '@services/mockBackend';
import { fetchAllChildren } from '@services/childrenService';
import { getChildTerminology } from '@utils/childTerminology';
import { TrendChart } from '@components/charts';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  ActionButton,
  InfoTip,
  EmptyState,
} from '@components/children';
import type {
  Child,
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

// Stats Card Component with neumorphism
interface StatsCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string | number;
  label: string;
  color?: string;
}

const StatsCard = memo(function StatsCard({ icon, value, label, color = COLORS.primary }: StatsCardProps) {
  const isWebPlatform = Platform.OS === 'web';
  return (
    <View style={[
      styles.statsCard,
      NEUMORPHISM.raisedSoft,
      isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
    ]}>
      <View style={[styles.statsIconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[styles.statsValue, { color }]}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </View>
  );
});

// Web Evaluation Card Component with neumorphism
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
  const [isPressed, setIsPressed] = useState(false);
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];
  const isWebPlatform = Platform.OS === 'web';

  const getWebShadow = () => {
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.card;
    return WEB_NEUMORPHISM.raisedSoft;
  };

  return (
    <Animated.View style={styles.webCardWrapper} entering={FadeInDown.delay(delay).duration(400)}>
      <Pressable
        style={[
          styles.webEvaluationCard,
          !isPressed && NEUMORPHISM.raisedSoft,
          isPressed && NEUMORPHISM.pressed,
          isHovered && styles.webEvaluationCardHover,
          isWebPlatform && getWebShadow(),
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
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

// Mobile Evaluation Card Component with neumorphism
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
  const [isPressed, setIsPressed] = useState(false);
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];
  const isWebPlatform = Platform.OS === 'web';

  return (
    <Pressable
      style={[
        styles.evaluationCard,
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && NEUMORPHISM.pressed,
        isWebPlatform && (isPressed ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
      ]}
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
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

// Filter Chip Component with neumorphism
interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

const FilterChip = memo(function FilterChip({ label, selected, onPress }: FilterChipProps) {
  const isWebPlatform = Platform.OS === 'web';
  return (
    <Pressable
      style={[
        styles.filterChip,
        !selected && NEUMORPHISM.raisedSoft,
        selected && styles.filterChipSelected,
        isWebPlatform && (!selected ? WEB_NEUMORPHISM.raisedSoft : {}),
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
  const { token, user } = useAuthStore();
  const terminology = getChildTerminology(user?.role);
  const media = useMedia();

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
      const [childrenResult, evaluationsResponse] = await Promise.all([
        fetchAllChildren(),
        appFetch(`${API_BASE_URL}/api/v1/evaluations?limit=100`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      ]);

      if (childrenResult.error) {
        setError(childrenResult.error);
        return;
      }

      if (!evaluationsResponse.ok) {
        if (evaluationsResponse.status === 401) {
          setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
          return;
        }
        throw new Error('Error al cargar los datos');
      }

      const evaluationsData: EvaluationsListResponse = await evaluationsResponse.json();

      setChildren(childrenResult.children);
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

  const selectedChildName = useMemo(() => {
    if (selectedChildId && childMap[selectedChildId]) {
      return childMap[selectedChildId].name;
    }
    return null;
  }, [selectedChildId, childMap]);

  const stats = useMemo(() => {
    const total = filteredEvaluations.length;
    const highRisk = filteredEvaluations.filter(e => e.risk_level === 'high').length;
    const mediumRisk = filteredEvaluations.filter(e => e.risk_level === 'medium').length;
    const lowRisk = filteredEvaluations.filter(e => e.risk_level === 'low' || e.risk_level === 'very_low').length;
    return { total, highRisk, mediumRisk, lowRisk };
  }, [filteredEvaluations]);

  const isWebPlatform = Platform.OS === 'web';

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
        <View style={[styles.errorIconContainer, NEUMORPHISM.pressed]}>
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

  // Web Layout with neumorphism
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
            <View style={[
              styles.emptyStateContainer,
              NEUMORPHISM.raised,
              isWebPlatform && WEB_NEUMORPHISM.card,
            ]}>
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
                  <Text style={styles.filterLabel}>Filtrar por {terminology.singular}:</Text>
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
                <View style={[
                  styles.emptyStateContainer,
                  NEUMORPHISM.raised,
                  isWebPlatform && WEB_NEUMORPHISM.card,
                ]}>
                  <EmptyState
                    icon="bar-chart-outline"
                    title={`No hay evaluaciones para este ${terminology.singular}`}
                    subtitle={`Selecciona otro ${terminology.singular} o realiza una nueva evaluación.`}
                    actionLabel="Nueva Evaluación"
                    onAction={handleNewEvaluation}
                  />
                </View>
              ) : (
                <>
                  {/* Trend Chart */}
                  {chartData.length >= 2 && (
                    <Animated.View 
                      style={[
                        styles.chartContainer,
                        NEUMORPHISM.raised,
                        isWebPlatform && WEB_NEUMORPHISM.card,
                      ]} 
                      entering={FadeInDown.delay(200).duration(400)}
                    >
                      <View style={styles.chartHeader}>
                        <View>
                          <Text style={styles.chartTitle}>Tendencia de Probabilidad</Text>
                          <Text style={styles.chartSubtitle}>Evolución del riesgo en el tiempo</Text>
                        </View>
                        <View style={styles.chartLegendBadge}>
                          <Ionicons name="analytics" size={16} color={COLORS.primary} />
                          <Text style={styles.chartLegendText}>{chartData.length} evaluaciones</Text>
                        </View>
                      </View>
                      <View style={styles.chartContent}>
                        <TrendChart data={chartData} height={280} />
                      </View>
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
                        childName={childMap[item.child_id]?.name || terminology.singular}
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

  // Mobile Layout with neumorphism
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
      <Animated.View style={[
        styles.card,
        NEUMORPHISM.raised,
        isWebPlatform && WEB_NEUMORPHISM.card,
      ]} entering={FadeIn.duration(400)}>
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
                <Text style={styles.filterLabel}>Filtrar por {terminology.singular}:</Text>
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
                title={`No hay evaluaciones para este ${terminology.singular}`}
                subtitle={`Selecciona otro ${terminology.singular} o realiza una nueva evaluación.`}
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
                <View style={[
                  styles.mobileStatsContainer,
                  NEUMORPHISM.raisedSoft,
                  isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
                ]}>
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
                      childName={childMap[item.child_id]?.name || terminology.singular}
                      onPress={() => handleEvaluationPress(item)}
                    />
                  ))}
                </View>

                {/* Info Tip */}
                <View style={[styles.infoTip, NEUMORPHISM.pressed]}>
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
    backgroundColor: COLORS.neumorphBg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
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
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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

  // Card - Mobile with neumorphism
  card: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: RADIUS.card,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Mobile Stats with neumorphism
  mobileStatsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
    backgroundColor: 'rgba(0,0,0,0.08)',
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

  // Filter Section with neumorphism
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
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  filterChipTextSelected: {
    color: COLORS.white,
  },

  // Evaluations List - Mobile with neumorphism
  evaluationsList: {
    gap: 12,
  },
  evaluationCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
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
    backgroundColor: COLORS.white,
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

  // Info Tip - Mobile with neumorphism
  infoTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 8,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Web Layout with neumorphism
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
    marginBottom: SPACING.xl,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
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
    borderBottomColor: 'rgba(0,0,0,0.06)',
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

  // Stats Row - Web with neumorphism
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: 32,
  },
  statsCard: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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

  // Chart Container with neumorphism
  chartContainer: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  chartSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  chartLegendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  chartLegendText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  chartContent: {
    width: '100%',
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

  // Web Evaluations Grid with neumorphism
  webEvaluationsGrid: {
    gap: SPACING.lg,
  },
  webCardWrapper: {
    width: '100%',
  },
  webEvaluationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  webEvaluationCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -2 }],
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
    backgroundColor: COLORS.white,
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

  // Empty State Container with neumorphism
  emptyStateContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 400,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
});
