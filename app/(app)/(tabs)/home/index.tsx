import { useState, useEffect, useCallback, useMemo } from 'react';
import { ScrollView, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { YStack, XStack, Text, Spinner } from 'tamagui';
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
const RISK_LEVEL_CONFIG: Record<RiskLevel, { color: string; label: string; bgColor: string }> = {
  very_low: { color: '#059669', label: 'Muy Bajo', bgColor: 'rgba(5, 150, 105, 0.15)' },
  low: { color: '#22c55e', label: 'Bajo', bgColor: 'rgba(34, 197, 94, 0.15)' },
  medium: { color: '#f59e0b', label: 'Medio', bgColor: 'rgba(245, 158, 11, 0.15)' },
  high: { color: '#ef4444', label: 'Alto', bgColor: 'rgba(239, 68, 68, 0.15)' },
};

/**
 * Diagnosis configuration for display
 */
const DIAGNOSIS_CONFIG: Record<Diagnosis, { color: string; label: string }> = {
  positive: { color: '#ef4444', label: 'Positivo' },
  negative: { color: '#22c55e', label: 'Negativo' },
};

/**
 * Calculate age from birth date string.
 */
function calculateAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

/**
 * Format date for display in Spanish
 */
function _formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Get time ago string
 */
function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Hoy';
  } else if (diffDays === 1) {
    return 'Ayer';
  } else if (diffDays < 7) {
    return `Hace ${diffDays} dias`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `Hace ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`;
  } else {
    const months = Math.floor(diffDays / 30);
    return `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`;
  }
}

interface ChildWithEvaluation {
  child: Child;
  lastEvaluation: EvaluationResult | null;
}

interface ChildDashboardCardProps {
  item: ChildWithEvaluation;
  onPress: () => void;
  onEvaluate: () => void;
}

function ChildDashboardCard({ item, onPress, onEvaluate }: ChildDashboardCardProps) {
  const { child, lastEvaluation } = item;
  const age = calculateAge(child.birth_date);

  return (
    <Card
      pressable
      elevation="small"
      fullWidth
      marginBottom="$3"
      onPress={onPress}
    >
      <YStack gap="$3">
        {/* Header with child info */}
        <XStack alignItems="center" gap="$3">
          {/* Avatar */}
          <YStack
            width={56}
            height={56}
            backgroundColor="$primary"
            borderRadius={28}
            alignItems="center"
            justifyContent="center"
          >
            <Feather name="user" size={28} color="white" />
          </YStack>

          {/* Child info */}
          <YStack flex={1} gap="$1">
            <Text fontSize="$4" fontWeight="600" color="$textPrimary">
              {child.name}
            </Text>
            <Text fontSize="$2" color="$textSecondary">
              {age} {age === 1 ? 'ano' : 'anos'}
            </Text>
          </YStack>

          {/* Quick evaluate button */}
          {child.consent_given && (
            <Button
              variant="primary"
              size="small"
              onPress={(e) => {
                e.stopPropagation();
                onEvaluate();
              }}
            >
              <XStack gap="$1" alignItems="center">
                <Feather name="camera" size={14} color="white" />
                <Text color="white" fontSize="$1" fontWeight="600">Evaluar</Text>
              </XStack>
            </Button>
          )}
        </XStack>

        {/* Last evaluation section */}
        {lastEvaluation ? (
          <YStack
            backgroundColor="$backgroundSecondary"
            padding="$3"
            borderRadius="$2"
            gap="$2"
          >
            <XStack justifyContent="space-between" alignItems="center">
              <Text fontSize="$2" color="$textSecondary">
                Ultima evaluacion
              </Text>
              <Text fontSize="$2" color="$textMuted">
                {getTimeAgo(lastEvaluation.evaluated_at)}
              </Text>
            </XStack>

            <XStack gap="$2" alignItems="center">
              {/* Risk level badge */}
              <XStack
                backgroundColor={RISK_LEVEL_CONFIG[lastEvaluation.risk_level].bgColor}
                paddingHorizontal="$2"
                paddingVertical="$1"
                borderRadius="$2"
                alignItems="center"
                gap="$1"
              >
                <Feather
                  name={lastEvaluation.risk_level === 'high' ? 'alert-triangle' : 'activity'}
                  size={12}
                  color={RISK_LEVEL_CONFIG[lastEvaluation.risk_level].color}
                />
                <Text
                  fontSize="$1"
                  fontWeight="600"
                  color={RISK_LEVEL_CONFIG[lastEvaluation.risk_level].color}
                >
                  {RISK_LEVEL_CONFIG[lastEvaluation.risk_level].label}
                </Text>
              </XStack>

              {/* Diagnosis badge */}
              <XStack
                backgroundColor={`${DIAGNOSIS_CONFIG[lastEvaluation.diagnosis].color}20`}
                paddingHorizontal="$2"
                paddingVertical="$1"
                borderRadius="$2"
                alignItems="center"
                gap="$1"
              >
                <Feather
                  name={lastEvaluation.diagnosis === 'negative' ? 'check-circle' : 'alert-circle'}
                  size={12}
                  color={DIAGNOSIS_CONFIG[lastEvaluation.diagnosis].color}
                />
                <Text
                  fontSize="$1"
                  fontWeight="600"
                  color={DIAGNOSIS_CONFIG[lastEvaluation.diagnosis].color}
                >
                  {DIAGNOSIS_CONFIG[lastEvaluation.diagnosis].label}
                </Text>
              </XStack>

              {/* Probability */}
              <Text fontSize="$1" color="$textSecondary">
                {lastEvaluation.probability.toFixed(1)}%
              </Text>
            </XStack>
          </YStack>
        ) : (
          <YStack
            backgroundColor="$backgroundSecondary"
            padding="$3"
            borderRadius="$2"
            alignItems="center"
          >
            <Text fontSize="$2" color="$textMuted" textAlign="center">
              {child.consent_given
                ? 'Sin evaluaciones - Realiza la primera evaluacion'
                : 'Activa el consentimiento para evaluar'}
            </Text>
          </YStack>
        )}
      </YStack>
    </Card>
  );
}

function EmptyState({ onAddChild }: { onAddChild: () => void }) {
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
        <Feather name="users" size={40} color="#4CAF50" />
      </YStack>
      <YStack alignItems="center" gap="$2">
        <Text fontSize="$5" fontWeight="600" color="$textPrimary" textAlign="center">
          Bienvenido a NutriCrece
        </Text>
        <Text fontSize="$3" color="$textSecondary" textAlign="center">
          Agrega a tus hijos para comenzar a realizar evaluaciones de anemia.
        </Text>
      </YStack>
      <Button
        variant="primary"
        size="large"
        onPress={onAddChild}
        marginTop="$2"
      >
        <XStack gap="$2" alignItems="center">
          <Feather name="plus" size={18} color="white" />
          <Text color="white" fontWeight="600">Agregar Nino</Text>
        </XStack>
      </Button>
    </YStack>
  );
}

interface StatCardProps {
  icon: 'users' | 'activity' | 'check-circle' | 'alert-circle';
  label: string;
  value: string | number;
  color: string;
}

function StatCard({ icon, label, value, color }: StatCardProps) {
  return (
    <YStack
      flex={1}
      backgroundColor="$backgroundSecondary"
      padding="$3"
      borderRadius="$3"
      alignItems="center"
      gap="$2"
    >
      <YStack
        width={40}
        height={40}
        backgroundColor={`${color}15`}
        borderRadius={20}
        alignItems="center"
        justifyContent="center"
      >
        <Feather name={icon} size={20} color={color} />
      </YStack>
      <Text fontSize="$6" fontWeight="700" color="$textPrimary">
        {value}
      </Text>
      <Text fontSize="$1" color="$textSecondary" textAlign="center">
        {label}
      </Text>
    </YStack>
  );
}

export default function HomeScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token, user } = useAuthStore();

  // Get children with their last evaluation
  const childrenWithEvaluations: ChildWithEvaluation[] = useMemo(() => {
    return children.map((child) => {
      const childEvaluations = evaluations
        .filter((e) => e.child_id === child.id)
        .sort((a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime());

      return {
        child,
        lastEvaluation: childEvaluations[0] || null,
      };
    });
  }, [children, evaluations]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalChildren = children.length;
    const totalEvaluations = evaluations.length;
    const highRiskCount = evaluations.filter((e) => e.risk_level === 'high').length;
    const negativeCount = evaluations.filter((e) => e.diagnosis === 'negative').length;

    return { totalChildren, totalEvaluations, highRiskCount, negativeCount };
  }, [children, evaluations]);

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
      setEvaluations(evaluationsData.evaluations);
    } catch (_err) {
      setError('No se pudo cargar el dashboard. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  // Fetch data on mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refetch data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchData(false);
    }, [fetchData])
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchData(false);
  }, [fetchData]);

  const handleAddChild = useCallback(() => {
    router.push('/(app)/(tabs)/children/new');
  }, []);

  const handleChildPress = useCallback((childId: string) => {
    router.push(`/(app)/(tabs)/children/${childId}`);
  }, []);

  const handleEvaluateChild = useCallback((childId: string) => {
    router.push({
      pathname: '/(app)/(tabs)/evaluations/capture',
      params: { childId },
    });
  }, []);

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <YStack flex={1} backgroundColor="$background" justifyContent="center" alignItems="center">
        <Spinner size="large" color="$primary" />
        <Text marginTop="$3" color="$textSecondary">Cargando...</Text>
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

  // Empty state (no children)
  if (children.length === 0) {
    return (
      <YStack flex={1} backgroundColor="$background">
        <EmptyState onAddChild={handleAddChild} />
      </YStack>
    );
  }

  const userName = user?.first_name || 'Usuario';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#ffffff' }}
      contentContainerStyle={{ paddingBottom: 24 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={['#4CAF50']}
          tintColor="#4CAF50"
        />
      }
    >
      {/* Welcome header */}
      <YStack paddingHorizontal="$4" paddingTop="$4" paddingBottom="$3">
        <Text fontSize="$3" color="$textSecondary">
          Hola,
        </Text>
        <Text fontSize="$7" fontWeight="700" color="$textPrimary">
          {userName}
        </Text>
      </YStack>

      {/* Quick action button */}
      <YStack paddingHorizontal="$4" marginBottom="$4">
        <Button
          variant="primary"
          size="large"
          fullWidth
          onPress={handleNewEvaluation}
        >
          <XStack gap="$2" alignItems="center" justifyContent="center">
            <Feather name="camera" size={20} color="white" />
            <Text color="white" fontWeight="600" fontSize="$4">Nueva Evaluacion</Text>
          </XStack>
        </Button>
      </YStack>

      {/* Stats cards */}
      <YStack paddingHorizontal="$4" marginBottom="$4">
        <XStack gap="$3">
          <StatCard
            icon="users"
            label="Ninos"
            value={stats.totalChildren}
            color="#4CAF50"
          />
          <StatCard
            icon="activity"
            label="Evaluaciones"
            value={stats.totalEvaluations}
            color="#2196F3"
          />
          <StatCard
            icon="check-circle"
            label="Negativos"
            value={stats.negativeCount}
            color="#22c55e"
          />
        </XStack>
      </YStack>

      {/* Children list header */}
      <XStack
        paddingHorizontal="$4"
        paddingVertical="$2"
        justifyContent="space-between"
        alignItems="center"
      >
        <Text fontSize="$4" fontWeight="600" color="$textPrimary">
          Mis Ninos
        </Text>
        <Button
          variant="outline"
          size="small"
          onPress={handleAddChild}
        >
          <XStack gap="$1" alignItems="center">
            <Feather name="plus" size={14} color="#4CAF50" />
            <Text color="$primary" fontSize="$2" fontWeight="500">Agregar</Text>
          </XStack>
        </Button>
      </XStack>

      {/* Children cards */}
      <YStack paddingHorizontal="$4" paddingTop="$2">
        {childrenWithEvaluations.map((item) => (
          <ChildDashboardCard
            key={item.child.id}
            item={item}
            onPress={() => handleChildPress(item.child.id)}
            onEvaluate={() => handleEvaluateChild(item.child.id)}
          />
        ))}
      </YStack>
    </ScrollView>
  );
}
