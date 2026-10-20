import { useState, useEffect, useCallback, memo } from 'react';
import { 
  View, 
  Text, 
  RefreshControl, 
  Pressable, 
  StyleSheet, 
  Platform,
  Image,
  StatusBar,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { appFetch } from '@services/mockBackend';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  calculateAge,
  getGenderColors,
  ActionButton,
  InfoTip,
  EmptyState,
} from '@components/children';
import type { Child, ChildrenListResponse } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

// Web Child Card with neumorphism
interface WebChildCardProps {
  child: Child;
  onPress: () => void;
  delay?: number;
}

const WebChildCard = memo(function WebChildCard({ child, onPress, delay = 0 }: WebChildCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const age = calculateAge(child.birth_date);
  const { main, light, label, icon } = getGenderColors(child.gender);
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
          styles.webChildCard,
          !isPressed && NEUMORPHISM.raisedSoft,
          isPressed && NEUMORPHISM.pressed,
          isHovered && styles.webChildCardHover,
          isWebPlatform && getWebShadow(),
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={`Seleccionar a ${child.name}`}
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
        <View style={[styles.webSelectButton, isHovered && styles.webSelectButtonHover]}>
          <Text style={[styles.webSelectButtonText, isHovered && styles.webSelectButtonTextHover]}>
            Seleccionar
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

// Mobile Child Card with neumorphism
interface ChildCardProps {
  child: Child;
  onPress: () => void;
}

const ChildCard = memo(function ChildCard({ child, onPress }: ChildCardProps) {
  const [isPressed, setIsPressed] = useState(false);
  const age = calculateAge(child.birth_date);
  const { main, label, icon } = getGenderColors(child.gender);
  const isWebPlatform = Platform.OS === 'web';

  return (
    <Pressable
      style={[
        styles.childCard,
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && NEUMORPHISM.pressed,
        isWebPlatform && (isPressed ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
      ]}
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      accessibilityRole="button"
      accessibilityLabel={`Seleccionar a ${child.name}`}
    >
      <View style={[styles.avatar, { backgroundColor: main }]}>
        <Ionicons name={icon} size={20} color={COLORS.white} />
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName} numberOfLines={1}>{child.name}</Text>
        <Text style={styles.childDetails}>
          {age} {age === 1 ? 'año' : 'años'} · {label}
        </Text>
      </View>
      <View style={styles.selectIndicator}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </Pressable>
  );
});

export default function SelectChildScreen() {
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
      const response = await appFetch(`${API_BASE_URL}/api/v1/children`, {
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
      const childrenWithConsent = data.children.filter(child => child.consent_given);
      setChildren(childrenWithConsent);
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

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchChildren(false);
  }, [fetchChildren]);

  const handleAddChild = useCallback(() => {
    router.push('/(app)/(tabs)/children/new');
  }, []);

  const handleSelectChild = useCallback((childId: string) => {
    router.push(`/(app)/(tabs)/evaluations/capture?childId=${childId}`);
  }, []);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  const isWebPlatform = Platform.OS === 'web';

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando niños...</Text>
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
          {/* Breadcrumb */}
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable style={styles.webBreadcrumb} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webBreadcrumbText}>Evaluaciones</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
              <Text style={styles.webBreadcrumbCurrent}>Seleccionar niño</Text>
            </Pressable>
          </Animated.View>

          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>Selecciona un Niño</Text>
              <Text style={styles.webSubtitle}>
                Elige cuál de tus hijos será evaluado para continuar con el proceso
              </Text>
            </View>
            <ActionButton 
              label="Agregar Niño" 
              onPress={handleAddChild} 
              icon="add"
              variant="secondary"
            />
          </Animated.View>

          {/* Content */}
          {children.length === 0 ? (
            <View style={[
              styles.emptyStateContainer,
              NEUMORPHISM.raisedSoft,
              isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
            ]}>
              <EmptyState
                icon="people-outline"
                title="No hay niños con consentimiento"
                subtitle="Para realizar una evaluación, primero debes registrar un niño y otorgar el consentimiento para evaluaciones."
                actionLabel="Agregar Niño"
                onAction={handleAddChild}
              />
            </View>
          ) : (
            <>
              {/* Section Header */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Niños disponibles</Text>
                <Text style={styles.sectionCount}>
                  {children.length} {children.length === 1 ? 'niño disponible' : 'niños disponibles'}
                </Text>
              </View>

              {/* Grid */}
              <View style={styles.webGrid}>
                {children.map((child, index) => (
                  <WebChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleSelectChild(child.id)}
                    delay={150 + index * 50}
                  />
                ))}
              </View>

              {/* Info Footer */}
              <InfoTip 
                text="Solo se muestran los niños con consentimiento activo para evaluaciones. Puedes gestionar el consentimiento desde el perfil de cada niño."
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
      <StatusBar barStyle="light-content" />
      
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
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleGoBack}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Content Card */}
        <View style={[
          styles.contentCard,
          NEUMORPHISM.raised,
          isWebPlatform && WEB_NEUMORPHISM.card,
        ]}>
          {children.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title="No hay niños registrados"
              subtitle="Para realizar una evaluación, primero debes registrar un niño."
              actionLabel="Agregar Niño"
              onAction={handleAddChild}
            />
          ) : (
            <>
              <Text style={styles.title}>Selecciona un</Text>
              <Text style={styles.subtitle}>niño para evaluar</Text>

              <View style={styles.childrenList}>
                {children.map((child) => (
                  <ChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleSelectChild(child.id)}
                  />
                ))}
              </View>

              <InfoTip 
                text="Solo se muestran los niños con consentimiento activo"
              />
            </>
          )}
        </View>
      </ScrollView>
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
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },
  scrollContent: {
    flexGrow: 1,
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
    width: 180,
    height: 70,
  },

  // Content Card - Mobile with neumorphism
  contentCard: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 20,
    marginTop: -24,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    marginBottom: 32,
    minHeight: 300,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 24,
  },

  // Children List - Mobile
  childrenList: {
    gap: SPACING.md,
    marginBottom: 20,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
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
  selectIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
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
  webBreadcrumbCurrent: {
    fontSize: 14,
    color: COLORS.textPrimary,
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

  // Web Grid
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xl,
  },
  webCardWrapper: {
    width: '100%',
    maxWidth: 320,
    minWidth: 260,
    flexGrow: 1,
    flexBasis: '23%',
  },
  webChildCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    height: '100%',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  webChildCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -4 }],
  },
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
  webSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    gap: 6,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
    } : {}),
  },
  webSelectButtonHover: {
    backgroundColor: COLORS.primary,
  },
  webSelectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webSelectButtonTextHover: {
    color: COLORS.white,
  },

  // Empty State Container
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
