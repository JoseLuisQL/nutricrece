import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';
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

interface EvaluationCardProps {
  evaluation: EvaluationResult;
  childName: string;
  onPress: () => void;
}

function EvaluationCard({ evaluation, childName, onPress }: EvaluationCardProps) {
  const riskConfig = RISK_LEVEL_CONFIG[evaluation.risk_level];
  const diagnosisConfig = DIAGNOSIS_CONFIG[evaluation.diagnosis];

  return (
    <Pressable 
      style={({ pressed }) => [styles.evaluationCard, pressed && styles.evaluationCardPressed]}
      onPress={onPress}
    >
      <View style={styles.evaluationHeader}>
        <View style={styles.evaluationInfo}>
          <Text style={styles.childName}>{childName}</Text>
          <Text style={styles.evaluationDate}>{formatDate(evaluation.evaluated_at)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
      </View>

      <View style={styles.badgesContainer}>
        <View style={[styles.badge, { backgroundColor: riskConfig.bgColor }]}>
          <Ionicons name={riskConfig.icon} size={14} color={riskConfig.color} />
          <Text style={[styles.badgeText, { color: riskConfig.color }]}>{riskConfig.label}</Text>
        </View>

        <View style={[styles.badge, { backgroundColor: diagnosisConfig.bgColor }]}>
          <Ionicons name={diagnosisConfig.icon} size={14} color={diagnosisConfig.color} />
          <Text style={[styles.badgeText, { color: diagnosisConfig.color }]}>{diagnosisConfig.label}</Text>
        </View>

        <Text style={styles.probabilityText}>{evaluation.probability.toFixed(1)}%</Text>
      </View>

      {evaluation.is_simulation && (
        <View style={styles.simulationBadge}>
          <Ionicons name="flash" size={12} color={COLORS.purple} />
          <Text style={styles.simulationText}>Simulacion</Text>
        </View>
      )}
    </Pressable>
  );
}

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Pressable
      style={[styles.filterChip, selected && styles.filterChipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function EmptyState({ hasFilter, onNewEvaluation }: { hasFilter: boolean; onNewEvaluation: () => void }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="bar-chart-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>
        {hasFilter ? 'No hay evaluaciones para este niño' : 'No hay evaluaciones'}
      </Text>
      <Text style={styles.emptyDescription}>
        {hasFilter
          ? 'Selecciona otro niño o realiza una nueva evaluación.'
          : 'Realiza la primera evaluación para ver el historial aquí.'}
      </Text>
      <Pressable style={styles.newEvaluationButton} onPress={onNewEvaluation}>
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.newEvaluationButtonText}>Nueva Evaluación</Text>
      </Pressable>
    </View>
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
      setEvaluations(evaluationsData.evaluations);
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
          <Pressable style={styles.retryButton} onPress={() => fetchData()}>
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

        {/* Evaluations list */}
        {filteredEvaluations.length === 0 ? (
          <EmptyState hasFilter={selectedChildId !== null} onNewEvaluation={handleNewEvaluation} />
        ) : (
          <FlatList
            data={filteredEvaluations}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <EvaluationCard
                evaluation={item}
                childName={childMap[item.child_id]?.name || 'Niño'}
                onPress={() => handleEvaluationPress(item)}
              />
            )}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
          />
        )}
      </>
    );
  };

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webCard}>
          <Text style={styles.webTitle}>Historial de Evaluaciones</Text>
          <Text style={styles.webSubtitle}>
            Consulta todas las evaluaciones realizadas
          </Text>
          {renderContent()}
        </View>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.headerTitle}>Historial de Evaluaciones</Text>
      </View>

      {/* Card */}
      <View style={styles.card}>
        {renderContent()}
      </View>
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
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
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
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 16,
    overflow: 'hidden',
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
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  filterChipTextSelected: {
    color: COLORS.white,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  evaluationCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  evaluationCardPressed: {
    opacity: 0.7,
  },
  evaluationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  evaluationInfo: {
    flex: 1,
  },
  childName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  evaluationDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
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
  probabilityText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
    marginTop: 8,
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
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
    marginTop: 8,
  },
  newEvaluationButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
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
