import { useState, useEffect, useCallback, memo } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  RefreshControl, 
  Pressable, 
  StyleSheet, 
  Platform,
  Image,
} from 'react-native';
import { router, useFocusEffect, Href } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';
import type { Child, ChildrenListResponse } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryHover: '#247A6B',
  primaryLight: '#B8E0D4',
  background: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  male: '#3B82F6',
  female: '#EC4899',
};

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

// Header Component
const Header = memo(function Header({ onAddChild }: { onAddChild: () => void }) {
  return (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Mis Niños</Text>
      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={onAddChild}
      >
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.addButtonText}>Agregar</Text>
      </Pressable>
    </View>
  );
});

// Child Card Component
interface ChildCardProps {
  child: Child;
  onPress: () => void;
}

const ChildCard = memo(function ChildCard({ child, onPress }: ChildCardProps) {
  const age = calculateAge(child.birth_date);
  const isMale = child.gender === 'male';

  return (
    <Pressable
      style={({ pressed }) => [styles.childCard, pressed && styles.childCardPressed]}
      onPress={onPress}
    >
      <View style={[styles.avatar, { backgroundColor: isMale ? COLORS.male : COLORS.female }]}>
        <Ionicons name={isMale ? 'male' : 'female'} size={24} color={COLORS.white} />
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.childDetails}>
          {age} {age === 1 ? 'año' : 'años'} • {isMale ? 'Niño' : 'Niña'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
    </Pressable>
  );
});

// Empty State Component
const EmptyState = memo(function EmptyState({ onAddChild }: { onAddChild: () => void }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="people-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>No tienes niños registrados</Text>
      <Text style={styles.emptySubtitle}>
        Agrega a tus hijos para comenzar a realizar evaluaciones de anemia.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.emptyButton, pressed && styles.emptyButtonPressed]}
        onPress={onAddChild}
      >
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Agregar Niño</Text>
      </Pressable>
    </View>
  );
});

export default function ChildrenScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuthStore();
  const media = useMedia();

  const fetchChildren = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/children`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError('Tu sesión ha expirado.');
          return;
        }
        throw new Error('Error al cargar');
      }

      const data: ChildrenListResponse = await response.json();
      setChildren(data.children);
    } catch (_err) {
      setError('No se pudieron cargar los niños.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useFocusEffect(
    useCallback(() => {
      fetchChildren(false);
    }, [fetchChildren])
  );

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
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable
          style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
          onPress={() => fetchChildren()}
        >
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  // Empty state
  if (children.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState onAddChild={handleAddChild} />
      </View>
    );
  }

  // Web layout with grid
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webHeader}>
          <View>
            <Text style={styles.webTitle}>Mis Niños</Text>
            <Text style={styles.webSubtitle}>{children.length} {children.length === 1 ? 'niño registrado' : 'niños registrados'}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.webAddButton, pressed && styles.webAddButtonPressed]}
            onPress={handleAddChild}
          >
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.webAddButtonText}>Agregar Niño</Text>
          </Pressable>
        </View>

        <View style={styles.webGrid}>
          {children.map((child) => (
            <Pressable
              key={child.id}
              style={({ pressed }) => [styles.webChildCard, pressed && styles.webChildCardPressed]}
              onPress={() => handleChildPress(child.id)}
            >
              <View style={[styles.webAvatar, { backgroundColor: child.gender === 'male' ? COLORS.male : COLORS.female }]}>
                <Ionicons name={child.gender === 'male' ? 'male' : 'female'} size={32} color={COLORS.white} />
              </View>
              <Text style={styles.webChildName}>{child.name}</Text>
              <Text style={styles.webChildDetails}>
                {calculateAge(child.birth_date)} años • {child.gender === 'male' ? 'Niño' : 'Niña'}
              </Text>
              <Pressable style={styles.webEvaluateButton}>
                <Text style={styles.webEvaluateButtonText}>Ver detalles</Text>
              </Pressable>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  // Mobile list
  return (
    <View style={styles.container}>
      <Header onAddChild={handleAddChild} />
      <FlatList
        data={children}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <ChildCard child={item} onPress={() => handleChildPress(item.id)} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  retryButtonPressed: {
    backgroundColor: COLORS.primaryLight,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.primary,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryHover,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  // List
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  // Child Card
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  childCardPressed: {
    backgroundColor: '#F9FAFB',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childInfo: {
    flex: 1,
    marginLeft: 14,
  },
  childName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  childDetails: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    maxWidth: 280,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  emptyButtonPressed: {
    backgroundColor: COLORS.primaryHover,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Web Layout
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 32,
  },
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  webAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  webAddButtonPressed: {
    backgroundColor: COLORS.primaryHover,
  },
  webAddButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  webChildCard: {
    width: 220,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  webChildCardPressed: {
    backgroundColor: '#F9FAFB',
  },
  webAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  webChildName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  webChildDetails: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  webEvaluateButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  webEvaluateButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
});
