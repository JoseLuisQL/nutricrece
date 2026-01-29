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
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import {
  COLORS,
  SHADOWS,
  RADIUS,
  SPACING,
  calculateAge,
  getGenderColors,
  ChildAvatar,
  EmptyState,
  ActionButton,
  InfoTip,
} from '@components/children';
import type { Child, ChildrenListResponse } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

// Header Component - Mobile only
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

// Child Card for Grid (Web)
interface WebChildCardProps {
  child: Child;
  onPress: () => void;
  delay?: number;
}

const WebChildCard = memo(function WebChildCard({ child, onPress, delay = 0 }: WebChildCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const age = calculateAge(child.birth_date);
  const { main, light, label, icon } = getGenderColors(child.gender);

  return (
    <Animated.View style={styles.webCardWrapper} entering={FadeInDown.delay(delay).duration(400)}>
      <Pressable
        style={[
          styles.webChildCard,
          isHovered && styles.webChildCardHover,
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalles de ${child.name}`}
      >
        {/* Avatar */}
        <View style={[styles.webAvatarContainer, { backgroundColor: light }]}>
          <View style={[styles.webAvatar, { backgroundColor: main }]}>
            <Ionicons name={icon} size={28} color={COLORS.white} />
          </View>
        </View>

        {/* Info */}
        <View style={styles.webCardContent}>
          <Text style={styles.webChildName} numberOfLines={1}>{child.name}</Text>
          <Text style={styles.webChildDetails}>
            {age} {age === 1 ? 'año' : 'años'} · {label}
          </Text>
        </View>

        {/* Action */}
        <View style={[styles.webViewButton, isHovered && styles.webViewButtonHover]}>
          <Text style={[styles.webViewButtonText, isHovered && styles.webViewButtonTextHover]}>
            Ver perfil
          </Text>
          <Ionicons 
            name="arrow-forward" 
            size={14} 
            color={isHovered ? COLORS.white : COLORS.primary} 
          />
        </View>
      </Pressable>
    </Animated.View>
  );
});

// Child Card for List (Mobile)
interface ChildCardProps {
  child: Child;
  onPress: () => void;
}

const ChildCard = memo(function ChildCard({ child, onPress }: ChildCardProps) {
  const age = calculateAge(child.birth_date);
  const { main, label } = getGenderColors(child.gender);

  return (
    <Pressable
      style={({ pressed }) => [styles.childCard, pressed && styles.childCardPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalles de ${child.name}`}
    >
      <View style={[styles.avatar, { backgroundColor: main }]}>
        <Ionicons name={child.gender === 'male' ? 'male' : 'female'} size={20} color={COLORS.white} />
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName} numberOfLines={1}>{child.name}</Text>
        <Text style={styles.childDetails}>
          {age} {age === 1 ? 'año' : 'años'} · {label}
        </Text>
      </View>
      <View style={styles.chevronContainer}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </Pressable>
  );
});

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
      <Text style={styles.statsValue}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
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
    if (showLoading) setIsLoading(true);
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
    } catch {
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
        <Text style={styles.loadingText}>Cargando…</Text>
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
          onPress={() => fetchChildren()} 
          variant="secondary"
        />
      </View>
    );
  }

  // Calculate stats
  const maleCount = children.filter(c => c.gender === 'male').length;
  const femaleCount = children.filter(c => c.gender === 'female').length;

  // Web Layout - Full width dashboard
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>Mis Niños</Text>
              <Text style={styles.webSubtitle}>
                Gestiona los perfiles de tus hijos y realiza evaluaciones
              </Text>
            </View>
            <ActionButton 
              label="Agregar Niño" 
              onPress={handleAddChild} 
              icon="add"
              size="lg"
            />
          </Animated.View>

          {/* Stats Row */}
          {children.length > 0 && (
            <Animated.View style={styles.statsRow} entering={FadeInDown.delay(100).duration(400)}>
              <StatsCard 
                icon="people" 
                value={children.length} 
                label="Niños registrados" 
              />
              <StatsCard 
                icon="male" 
                value={maleCount} 
                label="Niños" 
                color={COLORS.male}
              />
              <StatsCard 
                icon="female" 
                value={femaleCount} 
                label="Niñas" 
                color={COLORS.female}
              />
            </Animated.View>
          )}

          {/* Content */}
          {children.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <EmptyState
                icon="people-outline"
                title="No tienes niños registrados"
                subtitle="Agrega a tus hijos para comenzar a realizar evaluaciones de anemia preventivas."
                actionLabel="Agregar Niño"
                onAction={handleAddChild}
              />
            </View>
          ) : (
            <>
              {/* Section Header */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Perfiles</Text>
                <Text style={styles.sectionCount}>{children.length} {children.length === 1 ? 'perfil' : 'perfiles'}</Text>
              </View>

              {/* Grid */}
              <View style={[styles.webGrid, { gap: SPACING.xl }]}>
                {children.map((child, index) => (
                  <WebChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleChildPress(child.id)}
                    delay={150 + index * 50}
                  />
                ))}
              </View>

              {/* Info Footer */}
              <InfoTip 
                text="Selecciona un perfil para ver detalles, historial de evaluaciones y realizar nuevas evaluaciones."
                style={{ marginTop: SPACING.xxxl }}
              />
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      <Header />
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
              <Text style={styles.cardTitle}>Mis Niños</Text>
              <Text style={styles.cardSubtitle}>
                {children.length} {children.length === 1 ? 'niño registrado' : 'niños registrados'}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
              onPress={handleAddChild}
              accessibilityRole="button"
              accessibilityLabel="Agregar niño"
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
            </Pressable>
          </View>

          {/* Children List or Empty State */}
          {children.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="No tienes niños registrados"
              subtitle="Agrega a tus hijos para comenzar a realizar evaluaciones."
              actionLabel="Agregar Niño"
              onAction={handleAddChild}
            />
          ) : (
            <>
              <View style={styles.childrenList}>
                {children.map((child) => (
                  <ChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleChildPress(child.id)}
                  />
                ))}
              </View>
              <InfoTip 
                text="Toca en un niño para ver su perfil y realizar evaluaciones."
                style={{ marginTop: SPACING.xl }}
              />
            </>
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
  logo: {
    width: 180,
    height: 70,
  },

  // ScrollView
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Card - Mobile
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    ...SHADOWS.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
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

  // Add button - Mobile
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md,
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },

  // Children list - Mobile
  childrenList: {
    gap: SPACING.md,
  },

  // Child Card - Mobile
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  childCardPressed: {
    backgroundColor: COLORS.gray100,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childInfo: {
    flex: 1,
  },
  childName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  childDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  chevronContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Web Layout - Full Width Dashboard
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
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
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: 40,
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
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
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

  // Web Grid - Responsive
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  // Web Child Card Wrapper
  webCardWrapper: {
    width: '100%',
    maxWidth: 320,
    minWidth: 260,
    flexGrow: 1,
    flexBasis: '23%',
  },

  // Web Child Card
  webChildCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    height: '100%',
    ...SHADOWS.sm,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
      cursor: 'pointer',
    } : {}),
  },
  webChildCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -4 }],
    ...SHADOWS.lg,
  },

  // Web Avatar
  webAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  webAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Web Card Content
  webCardContent: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  webChildName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  webChildDetails: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Web View Button
  webViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    gap: 6,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
    } : {}),
  },
  webViewButtonHover: {
    backgroundColor: COLORS.primary,
  },
  webViewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webViewButtonTextHover: {
    color: COLORS.white,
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
