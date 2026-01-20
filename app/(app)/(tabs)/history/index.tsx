import { useState, useEffect, useCallback, useMemo } from 'react';
import { FlatList, RefreshControl, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { YStack, XStack, Text, Spinner, ScrollView } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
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

/**
 * Risk level configuration for display
 */
const RISK_LEVEL_CONFIG: Record<RiskLevel, { color: string; label: string }> = {
  very_low: { color: '#059669', label: 'Muy Bajo' },
  low: { color: '#22c55e', label: 'Bajo' },
  medium: { color: '#f59e0b', label: 'Medio' },
  high: { color: '#ef4444', label: 'Alto' },
};

/**
 * Diagnosis configuration for display
 */
const DIAGNOSIS_CONFIG: Record<Diagnosis, { color: string; label: string; icon: 'check-circle' | 'alert-circle' }> = {
  positive: { color: '#ef4444', label: 'Positivo', icon: 'alert-circle' },
  negative: { color: '#22c55e', label: 'Negativo', icon: 'check-circle' },
};

/**
 * Format date for display in Spanish
 */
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
    <Card
      pressable
      elevation="small"
      fullWidth
      marginBottom="$2"
      onPress={onPress}
    >
      <YStack gap="$3">
        {/* Header with child name and date */}
        <XStack justifyContent="space-between" alignItems="flex-start">
          <YStack gap="$1" flex={1}>
            <Text fontSize="$4" fontWeight="600" color="$textPrimary">
              {childName}
            </Text>
            <Text fontSize="$2" color="$textSecondary">
              {formatDate(evaluation.evaluated_at)}
            </Text>
          </YStack>
          <Feather name="chevron-right" size={20} color="#9E9E9E" />
        </XStack>

        {/* Result row */}
        <XStack gap="$3" alignItems="center">
          {/* Risk level badge */}
          <XStack
            backgroundColor={`${riskConfig.color}20`}
            paddingHorizontal="$3"
            paddingVertical="$1"
            borderRadius="$2"
            alignItems="center"
            gap="$1"
          >
            <Feather
              name={evaluation.risk_level === 'high' ? 'alert-triangle' : 'activity'}
              size={14}
              color={riskConfig.color}
            />
            <Text fontSize="$2" fontWeight="600" color={riskConfig.color}>
              {riskConfig.label}
            </Text>
          </XStack>

          {/* Diagnosis badge */}
          <XStack
            backgroundColor={`${diagnosisConfig.color}20`}
            paddingHorizontal="$3"
            paddingVertical="$1"
            borderRadius="$2"
            alignItems="center"
            gap="$1"
          >
            <Feather name={diagnosisConfig.icon} size={14} color={diagnosisConfig.color} />
            <Text fontSize="$2" fontWeight="600" color={diagnosisConfig.color}>
              {diagnosisConfig.label}
            </Text>
          </XStack>

          {/* Probability */}
          <Text fontSize="$2" color="$textSecondary">
            {evaluation.probability.toFixed(1)}%
          </Text>
        </XStack>

        {/* Simulation badge if applicable */}
        {evaluation.is_simulation && (
          <XStack
            backgroundColor="rgba(139, 92, 246, 0.1)"
            paddingHorizontal="$2"
            paddingVertical="$1"
            borderRadius="$2"
            alignItems="center"
            gap="$1"
            alignSelf="flex-start"
          >
            <Feather name="zap" size={12} color="#8b5cf6" />
            <Text fontSize="$1" color="#8b5cf6" fontWeight="500">
              Simulacion
            </Text>
          </XStack>
        )}
      </YStack>
    </Card>
  );
}

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Button
      variant={selected ? 'primary' : 'outline'}
      size="small"
      onPress={onPress}
    >
      <Text
        color={selected ? 'white' : '$primary'}
        fontWeight="500"
        fontSize="$2"
      >
        {label}
      </Text>
    </Button>
  );
}

function EmptyState({ hasFilter }: { hasFilter: boolean }) {
  return (
    <YStack
      flex={1}
      justifyContent="center"
      alignItems="center"
      padding="$4"
      gap="$4"
    >
      <YStack
        width={80}
        height={80}
        backgroundColor="$primary"
        borderRadius={40}
        alignItems="center"
        justifyContent="center"
        opacity={0.2}
      >
        <Feather name="bar-chart-2" size={40} color="#4CAF50" />
      </YStack>
      <YStack alignItems="center" gap="$2">
        <Text fontSize="$5" fontWeight="600" color="$textPrimary" textAlign="center">
          {hasFilter ? 'No hay evaluaciones para este nino' : 'No hay evaluaciones'}
        </Text>
        <Text fontSize="$3" color="$textSecondary" textAlign="center">
          {hasFilter
            ? 'Selecciona otro nino o realiza una nueva evaluacion.'
            : 'Realiza la primera evaluacion para ver el historial aqui.'}
        </Text>
      </YStack>
      <Button
        variant="primary"
        size="large"
        onPress={() => router.push('/(app)/(tabs)/evaluations/select-child')}
        marginTop="$2"
      >
        <XStack gap="$2" alignItems="center">
          <Feather name="plus" size={18} color="white" />
          <Text color="white" fontWeight="600">Nueva Evaluacion</Text>
        </XStack>
      </Button>
    </YStack>
  );
}

/**
 * Simple trend chart component
 */
function TrendChart({ evaluations }: { evaluations: EvaluationResult[] }) {
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 64; // padding
  const chartHeight = 120;
  const maxPoints = 7;

  // Get last N evaluations sorted by date ascending for trend
  const chartData = useMemo(() => {
    const sorted = [...evaluations]
      .sort((a, b) => new Date(a.evaluated_at).getTime() - new Date(b.evaluated_at).getTime())
      .slice(-maxPoints);
    return sorted;
  }, [evaluations]);

  if (chartData.length < 2) {
    return null;
  }

  // Calculate positions
  const padding = 20;
  const availableWidth = chartWidth - padding * 2;
  const availableHeight = chartHeight - padding * 2;
  const stepX = availableWidth / (chartData.length - 1);

  const points = chartData.map((item, index) => ({
    x: padding + index * stepX,
    y: padding + availableHeight - (item.probability / 100) * availableHeight,
    probability: item.probability,
    date: new Date(item.evaluated_at),
  }));

  return (
    <YStack
      backgroundColor="$backgroundSecondary"
      padding="$4"
      borderRadius="$3"
      marginBottom="$4"
    >
      <Text fontSize="$3" fontWeight="600" color="$textPrimary" marginBottom="$3">
        Tendencia de Probabilidad
      </Text>
      <YStack height={chartHeight} position="relative">
        {/* Y-axis labels */}
        <Text
          position="absolute"
          left={0}
          top={padding - 8}
          fontSize="$1"
          color="$textMuted"
        >
          100%
        </Text>
        <Text
          position="absolute"
          left={0}
          top={padding + availableHeight / 2 - 8}
          fontSize="$1"
          color="$textMuted"
        >
          50%
        </Text>
        <Text
          position="absolute"
          left={0}
          bottom={padding - 8}
          fontSize="$1"
          color="$textMuted"
        >
          0%
        </Text>

        {/* Grid lines */}
        <YStack
          position="absolute"
          left={padding}
          right={padding}
          top={padding}
          height={1}
          backgroundColor="$borderColor"
          opacity={0.3}
        />
        <YStack
          position="absolute"
          left={padding}
          right={padding}
          top={padding + availableHeight / 2}
          height={1}
          backgroundColor="$borderColor"
          opacity={0.3}
        />
        <YStack
          position="absolute"
          left={padding}
          right={padding}
          bottom={padding}
          height={1}
          backgroundColor="$borderColor"
          opacity={0.3}
        />

        {/* Data points */}
        {points.map((point, index) => {
          const color = point.probability > 70 ? '#ef4444' : point.probability > 50 ? '#f59e0b' : '#22c55e';
          return (
            <YStack
              key={index}
              position="absolute"
              left={point.x - 6}
              top={point.y - 6}
              width={12}
              height={12}
              backgroundColor={color}
              borderRadius={6}
              borderWidth={2}
              borderColor="white"
            />
          );
        })}

        {/* Connecting lines (simplified - using overlapping views) */}
        {points.slice(1).map((point, index) => {
          const prevPoint = points[index];
          const dx = point.x - prevPoint.x;
          const dy = point.y - prevPoint.y;
          const length = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);

          return (
            <YStack
              key={`line-${index}`}
              position="absolute"
              left={prevPoint.x}
              top={prevPoint.y - 1}
              width={length}
              height={2}
              backgroundColor="#4CAF50"
              opacity={0.6}
              style={{ transform: [{ rotate: `${angle}deg` }], transformOrigin: 'left center' }}
            />
          );
        })}
      </YStack>

      {/* X-axis date labels */}
      <XStack justifyContent="space-between" paddingHorizontal="$2" marginTop="$2">
        <Text fontSize="$1" color="$textMuted">
          {new Date(chartData[0].evaluated_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
        </Text>
        <Text fontSize="$1" color="$textMuted">
          {new Date(chartData[chartData.length - 1].evaluated_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
        </Text>
      </XStack>
    </YStack>
  );
}

export default function HistoryScreen() {
  const [evaluations, setEvaluations] = useState<EvaluationResult[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuthStore();

  // Create child map for quick lookup
  const childMap = useMemo(() => {
    const map: Record<string, Child> = {};
    children.forEach((child) => {
      map[child.id] = child;
    });
    return map;
  }, [children]);

  // Filter evaluations by selected child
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
      // Fetch children and evaluations in parallel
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
      setEvaluations(evaluationsData.evaluations);
    } catch (_err) {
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
      pathname: '/(app)/(tabs)/evaluations/results',
      params: {
        diagnosis: evaluation.diagnosis,
        probability: evaluation.probability.toString(),
        riskLevel: evaluation.risk_level,
        isSimulation: evaluation.is_simulation.toString(),
        childId: evaluation.child_id,
      },
    });
  }, []);

  const handleFilterChange = useCallback((childId: string | null) => {
    setSelectedChildId(childId);
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <YStack flex={1} backgroundColor="$background" justifyContent="center" alignItems="center">
        <Spinner size="large" color="$primary" />
        <Text marginTop="$3" color="$textSecondary">Cargando historial...</Text>
      </YStack>
    );
  }

  // Error state
  if (error) {
    return (
      <YStack
        flex={1}
        backgroundColor="$background"
        justifyContent="center"
        alignItems="center"
        padding="$4"
        gap="$4"
      >
        <Feather name="alert-circle" size={48} color="#F44336" />
        <Text fontSize="$4" color="$danger" textAlign="center">
          {error}
        </Text>
        <Button variant="outline" onPress={() => fetchData()}>
          Reintentar
        </Button>
      </YStack>
    );
  }

  // Empty state (no evaluations at all)
  if (evaluations.length === 0) {
    return (
      <YStack flex={1} backgroundColor="$background">
        <EmptyState hasFilter={false} />
      </YStack>
    );
  }

  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Header */}
      <XStack
        paddingHorizontal="$4"
        paddingVertical="$3"
        alignItems="center"
      >
        <Text fontSize="$5" fontWeight="600" color="$textPrimary">
          Historial
        </Text>
      </XStack>

      {/* Filter chips */}
      {children.length > 0 && (
        <YStack paddingHorizontal="$4" marginBottom="$3">
          <Text fontSize="$2" color="$textSecondary" marginBottom="$2">
            Filtrar por nino:
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <XStack gap="$2" paddingRight="$4">
              <FilterChip
                label="Todos"
                selected={selectedChildId === null}
                onPress={() => handleFilterChange(null)}
              />
              {children.map((child) => (
                <FilterChip
                  key={child.id}
                  label={child.name}
                  selected={selectedChildId === child.id}
                  onPress={() => handleFilterChange(child.id)}
                />
              ))}
            </XStack>
          </ScrollView>
        </YStack>
      )}

      {/* Trend chart */}
      {filteredEvaluations.length >= 2 && (
        <YStack paddingHorizontal="$4">
          <TrendChart evaluations={filteredEvaluations} />
        </YStack>
      )}

      {/* Evaluations list or empty state */}
      {filteredEvaluations.length === 0 ? (
        <EmptyState hasFilter={selectedChildId !== null} />
      ) : (
        <FlatList
          data={filteredEvaluations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
          renderItem={({ item }) => (
            <EvaluationCard
              evaluation={item}
              childName={childMap[item.child_id]?.name || 'Nino'}
              onPress={() => handleEvaluationPress(item)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#4CAF50']}
              tintColor="#4CAF50"
            />
          }
        />
      )}
    </YStack>
  );
}
