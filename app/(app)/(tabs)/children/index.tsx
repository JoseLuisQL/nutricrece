import { useState, useEffect, useCallback } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { router, Href } from 'expo-router';
import { YStack, XStack, Text, Spinner } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { useAuthStore } from '@stores/authStore';
import type { Child, ChildrenListResponse } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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
 * Format gender for display in Spanish.
 */
function formatGender(gender: string): string {
  switch (gender) {
    case 'male':
      return 'Masculino';
    case 'female':
      return 'Femenino';
    default:
      return 'Otro';
  }
}

interface ChildCardProps {
  child: Child;
  onPress: () => void;
}

function ChildCard({ child, onPress }: ChildCardProps) {
  const age = calculateAge(child.birth_date);

  return (
    <Card
      pressable
      elevation="small"
      fullWidth
      marginBottom="$2"
      onPress={onPress}
    >
      <XStack alignItems="center" gap="$3">
        {/* Avatar placeholder */}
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
          <XStack gap="$2" alignItems="center">
            <Text fontSize="$2" color="$textSecondary">
              {age} {age === 1 ? 'año' : 'años'}
            </Text>
            <Text fontSize="$2" color="$textMuted">•</Text>
            <Text fontSize="$2" color="$textSecondary">
              {formatGender(child.gender)}
            </Text>
          </XStack>
        </YStack>

        {/* Chevron indicator */}
        <Feather name="chevron-right" size={20} color="#9E9E9E" />
      </XStack>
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
          No tienes niños registrados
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
          <Text color="white" fontWeight="600">Agregar Niño</Text>
        </XStack>
      </Button>
    </YStack>
  );
}

export default function ChildrenScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuthStore();

  const fetchChildren = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/children`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
          return;
        }
        throw new Error('Error al cargar los niños');
      }

      const data: ChildrenListResponse = await response.json();
      setChildren(data.children);
    } catch (_err) {
      setError('No se pudieron cargar los niños. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchChildren(false);
  }, [fetchChildren]);

  const handleAddChild = useCallback(() => {
    router.push('/(app)/(tabs)/children/new');
  }, []);

  const handleChildPress = useCallback((childId: string) => {
    router.push(`/(app)/(tabs)/children/${childId}` as Href);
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
        <Button variant="outline" onPress={() => fetchChildren()}>
          Reintentar
        </Button>
      </YStack>
    );
  }

  // Empty state
  if (children.length === 0) {
    return (
      <YStack flex={1} backgroundColor="$background">
        <EmptyState onAddChild={handleAddChild} />
      </YStack>
    );
  }

  // List of children
  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Header with add button */}
      <XStack
        paddingHorizontal="$4"
        paddingVertical="$3"
        justifyContent="space-between"
        alignItems="center"
      >
        <Text fontSize="$5" fontWeight="600" color="$textPrimary">
          Mis Niños
        </Text>
        <Button
          variant="primary"
          size="small"
          onPress={handleAddChild}
        >
          <XStack gap="$1" alignItems="center">
            <Feather name="plus" size={16} color="white" />
            <Text color="white" fontWeight="600" fontSize="$2">Agregar</Text>
          </XStack>
        </Button>
      </XStack>

      {/* Children list */}
      <FlatList
        data={children}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
        renderItem={({ item }) => (
          <ChildCard
            child={item}
            onPress={() => handleChildPress(item.id)}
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
    </YStack>
  );
}
