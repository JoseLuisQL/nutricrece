import { useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import { router, useFocusEffect, Href } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  Layout,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import type { Child, ChildrenListResponse } from '@/types';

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
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  male: '#3B82F6',
  maleLight: '#DBEAFE',
  female: '#EC4899',
  femaleLight: '#FCE7F3',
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

// Header Component - Curved green header with logo (matching results module)
const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

// Child Card Component - Updated to match results module style
interface ChildCardProps {
  child: Child;
  onPress: () => void;
  index: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ChildCard = memo(function ChildCard({ child, onPress, index }: ChildCardProps) {
  const age = calculateAge(child.birth_date);
  const isMale = child.gender === 'male';
  const genderColor = isMale ? COLORS.male : COLORS.female;
  const genderBgColor = isMale ? COLORS.maleLight : COLORS.femaleLight;

  return (
    <AnimatedPressable
      style={({ pressed }) => [styles.childCard, pressed && styles.childCardPressed]}
      onPress={onPress}
      entering={FadeInDown.delay(index * 100).duration(400).springify()}
      layout={Layout.springify()}
    >
      <View style={[styles.avatar, { backgroundColor: genderBgColor }]}>
        <View style={[styles.avatarInner, { backgroundColor: genderColor }]}>
          <Ionicons name={isMale ? 'male' : 'female'} size={20} color={COLORS.white} />
        </View>
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName}>{child.name}</Text>
        <Text style={styles.childDetails}>
          {age} {age === 1 ? 'ano' : 'anos'} • {isMale ? 'Nino' : 'Nina'}
        </Text>
      </View>
      <View style={styles.arrowContainer}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </AnimatedPressable>
  );
});

// Empty State Component - Updated to match results module style
const EmptyState = memo(function EmptyState({ onAddChild }: { onAddChild: () => void }) {
  return (
    <Animated.View style={styles.emptyContainer} entering={FadeIn.duration(400)}>
      <View style={styles.emptyIconContainer}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="people-outline" size={40} color={COLORS.primary} />
        </View>
      </View>
      <Text style={styles.emptyTitle}>No tienes ninos registrados</Text>
      <Text style={styles.emptySubtitle}>
        Agrega a tus hijos para comenzar a realizar evaluaciones de anemia.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
        onPress={onAddChild}
      >
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.primaryButtonText}>Agregar Nino</Text>
      </Pressable>
    </Animated.View>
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
          setError('Tu sesion ha expirado.');
          return;
        }
        throw new Error('Error al cargar');
      }

      const data: ChildrenListResponse = await response.json();
      setChildren(data.children);
    } catch (_err) {
      setError('No se pudieron cargar los ninos.');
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
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}
          onPress={() => fetchChildren()}
        >
          <Text style={styles.secondaryButtonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  // Web Layout - Centered card with grid
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {/* Header */}
            <View style={styles.webHeader}>
              <View>
                <Text style={styles.webTitle}>Mis Ninos</Text>
                <Text style={styles.webSubtitle}>
                  {children.length} {children.length === 1 ? 'nino registrado' : 'ninos registrados'}
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.webAddButton, pressed && styles.webAddButtonPressed]}
                onPress={handleAddChild}
              >
                <Ionicons name="add" size={20} color={COLORS.white} />
                <Text style={styles.webAddButtonText}>Agregar Nino</Text>
              </Pressable>
            </View>

            {/* Empty state for web */}
            {children.length === 0 ? (
              <EmptyState onAddChild={handleAddChild} />
            ) : (
              /* Children grid */
              <View style={styles.webGrid}>
                {children.map((child, index) => (
                  <Animated.View
                    key={child.id}
                    entering={FadeInDown.delay(index * 100).duration(400)}
                  >
                    <Pressable
                      style={({ pressed }) => [styles.webChildCard, pressed && styles.webChildCardPressed]}
                      onPress={() => handleChildPress(child.id)}
                    >
                      <View style={[
                        styles.webAvatar,
                        { backgroundColor: child.gender === 'male' ? COLORS.maleLight : COLORS.femaleLight }
                      ]}>
                        <View style={[
                          styles.webAvatarInner,
                          { backgroundColor: child.gender === 'male' ? COLORS.male : COLORS.female }
                        ]}>
                          <Ionicons
                            name={child.gender === 'male' ? 'male' : 'female'}
                            size={28}
                            color={COLORS.white}
                          />
                        </View>
                      </View>
                      <Text style={styles.webChildName}>{child.name}</Text>
                      <Text style={styles.webChildDetails}>
                        {calculateAge(child.birth_date)} anos • {child.gender === 'male' ? 'Nino' : 'Nina'}
                      </Text>
                      <Pressable
                        style={({ pressed }) => [
                          styles.webViewButton,
                          pressed && styles.webViewButtonPressed
                        ]}
                        onPress={() => handleChildPress(child.id)}
                      >
                        <Text style={styles.webViewButtonText}>Ver detalles</Text>
                        <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                      </Pressable>
                    </Pressable>
                  </Animated.View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card (matching results module)
  return (
    <View style={styles.container}>
      {/* Curved Header */}
      <Header />

      {/* Floating Card */}
      <ScrollView
        style={styles.scrollView}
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
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Card Header */}
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>Mis Ninos</Text>
              <Text style={styles.cardSubtitle}>
                {children.length} {children.length === 1 ? 'nino registrado' : 'ninos registrados'}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
              onPress={handleAddChild}
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
            </Pressable>
          </View>

          {/* Children List or Empty State */}
          {children.length === 0 ? (
            <EmptyState onAddChild={handleAddChild} />
          ) : (
            <View style={styles.childrenList}>
              {children.map((child, index) => (
                <ChildCard
                  key={child.id}
                  child={child}
                  onPress={() => handleChildPress(child.id)}
                  index={index}
                />
              ))}
            </View>
          )}

          {/* Info tip */}
          {children.length > 0 && (
            <Animated.View
              style={styles.infoContainer}
              entering={FadeIn.delay(children.length * 100 + 200).duration(400)}
            >
              <Ionicons name="information-circle" size={18} color={COLORS.primary} />
              <Text style={styles.infoText}>
                Toca en un nino para ver su perfil y realizar evaluaciones.
              </Text>
            </Animated.View>
          )}
        </Animated.View>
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
    padding: 24,
    gap: 16,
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
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },

  // Header - Curved green header with logo (matching results module)
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 180,
    height: 70,
  },

  // ScrollView for floating card
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Floating Card (matching results module)
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  // Add button (circular for mobile)
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },

  // Children list container
  childrenList: {
    gap: 12,
  },

  // Child Card - Updated to match results module style
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
  },
  childCardPressed: {
    backgroundColor: COLORS.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  arrowContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Info container
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Empty State - Updated to match results module
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    maxWidth: 280,
  },

  // Buttons (matching results module style)
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },

  // Web Layout - Centered card approach (matching results module)
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 32,
    minHeight: '100%',
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 40,
    width: '100%',
    maxWidth: 800,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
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
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  webAddButtonPressed: {
    backgroundColor: COLORS.primaryDark,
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
    justifyContent: 'flex-start',
  },
  webChildCard: {
    width: 220,
    backgroundColor: COLORS.grayLight,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  webChildCardPressed: {
    backgroundColor: COLORS.border,
  },
  webAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  webAvatarInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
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
    textAlign: 'center',
  },
  webViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    gap: 4,
  },
  webViewButtonPressed: {
    backgroundColor: COLORS.primary,
  },
  webViewButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
