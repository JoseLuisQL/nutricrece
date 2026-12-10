import { useState, useEffect, useCallback, memo } from 'react';
import { ScrollView, RefreshControl, StyleSheet, View, Pressable, Platform, Image } from 'react-native';
import { router, useFocusEffect, Href } from 'expo-router';
import { Text, Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { fetchAllChildren } from '@services/childrenService';
import { getChildTerminology } from '@utils/childTerminology';
import {
  COLORS,
  SPACING,
  RADIUS,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
} from '@components/children';
import type { Child } from '@/types';

// Header para web con neumorphism profesional
const WebHeader = memo(function WebHeader({
  userName,
  onLogout,
}: {
  userName: string;
  onLogout: () => void;
}) {
  const [isNotifHovered, setIsNotifHovered] = useState(false);
  
  return (
    <Animated.View 
      style={styles.webHeader}
      entering={FadeInDown.duration(400)}
    >
      <View style={styles.webHeaderLeft}>
        <Text style={styles.webWelcome}>Bienvenido a NutriCrece</Text>
        <Text style={styles.webWelcomeSubtitle}>
          Hola, <Text style={styles.webUserName}>{userName}</Text>. ¿Qué deseas hacer hoy?
        </Text>
      </View>
      <View style={styles.webHeaderRight}>
        <Pressable
          style={styles.webLogoutButton}
          onPress={onLogout}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.webLogoutButtonText}>Cerrar sesión</Text>
        </Pressable>
        <Pressable 
          style={[
            styles.webNotificationBtn,
            isNotifHovered && styles.webNotificationBtnHover,
          ]}
          onHoverIn={() => setIsNotifHovered(true)}
          onHoverOut={() => setIsNotifHovered(false)}
        >
          <Ionicons 
            name="notifications-outline" 
            size={20} 
            color={isNotifHovered ? COLORS.primary : COLORS.textSecondary} 
          />
        </Pressable>
        <View style={styles.webAvatarContainer}>
          <View style={styles.webAvatar}>
            <Ionicons name="person" size={18} color={COLORS.white} />
          </View>
          <View style={styles.webAvatarBadge}>
            <Ionicons name="checkmark" size={10} color={COLORS.white} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

// Banner hero profesional
const WebHeroBanner = memo(function WebHeroBanner() {
  return (
    <Animated.View 
      style={styles.webHeroBanner}
      entering={FadeIn.delay(100).duration(500)}
    >
      <Image
        source={require('../../../../assets/images/ilustracion_familia.png')}
        style={styles.webHeroImage}
        resizeMode="cover"
      />
      <View style={styles.webHeroGradient} />
      <View style={styles.webHeroContent}>
        <View style={styles.webHeroBadge}>
          <Ionicons name="shield-checkmark" size={16} color={COLORS.white} />
          <Text style={styles.webHeroBadgeText}>Prevención sin dolor</Text>
        </View>
        <Text style={styles.webHeroTitle}>
          NutriCrece: Tu aliado{'\n'}para un futuro saludable.
        </Text>
        <Text style={styles.webHeroSubtitle}>
          Prevención de anemia sin dolor, desde casa.
        </Text>
      </View>
      <View style={styles.webHeroPattern} />
    </Animated.View>
  );
});

// Dashboard Card profesional con iconos mejorados
interface DashboardCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
  variant?: 'primary' | 'default';
  delay?: number;
}

const DashboardCard = memo(function DashboardCard({ 
  icon, 
  title, 
  description, 
  onPress, 
  variant = 'default',
  delay = 0,
}: DashboardCardProps) {
  const isPrimary = variant === 'primary';
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Animated.View 
      style={styles.dashboardCardWrapper}
      entering={FadeInUp.delay(delay).duration(400)}
    >
      <Pressable
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={[
          styles.dashboardCard,
          isPrimary ? styles.dashboardCardPrimary : styles.dashboardCardDefault,
          isHovered && styles.dashboardCardHover,
          isPressed && styles.dashboardCardPressed,
        ]}
      >
        {/* Icon container with professional neumorphism */}
        <View style={[
          styles.dashboardIconOuter,
          isPrimary ? styles.dashboardIconOuterPrimary : styles.dashboardIconOuterDefault,
        ]}>
          <View style={[
            styles.dashboardIconInner,
            isPrimary ? styles.dashboardIconInnerPrimary : styles.dashboardIconInnerDefault,
          ]}>
            <Ionicons 
              name={icon} 
              size={28} 
              color={isPrimary ? COLORS.white : COLORS.primary} 
            />
          </View>
        </View>

        {/* Content */}
        <Text style={[
          styles.dashboardTitle, 
          isPrimary && styles.dashboardTitlePrimary
        ]}>
          {title}
        </Text>
        <Text style={[
          styles.dashboardDescription, 
          isPrimary && styles.dashboardDescriptionPrimary
        ]}>
          {description}
        </Text>

        {/* Hover indicator */}
        <View style={[
          styles.dashboardArrow,
          { opacity: isHovered ? 1 : 0, transform: [{ translateX: isHovered ? 0 : -8 }] }
        ]}>
          <View style={[
            styles.dashboardArrowCircle,
            isPrimary && styles.dashboardArrowCirclePrimary,
          ]}>
            <Ionicons 
              name="arrow-forward" 
              size={16} 
              color={isPrimary ? COLORS.primary : COLORS.white} 
            />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

// Section Title Component
const SectionTitle = memo(function SectionTitle({ 
  title, 
  subtitle,
  delay = 0,
}: { 
  title: string; 
  subtitle?: string;
  delay?: number;
}) {
  return (
    <Animated.View 
      style={styles.sectionHeader}
      entering={FadeInDown.delay(delay).duration(300)}
    >
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    </Animated.View>
  );
});

// Stats Card para mostrar metricas
interface StatsCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  color: string;
  delay?: number;
}

const StatsCard = memo(function StatsCard({ icon, value, label, color, delay = 0 }: StatsCardProps) {
  return (
    <Animated.View 
      style={styles.statsCard}
      entering={FadeInUp.delay(delay).duration(400)}
    >
      <View style={[styles.statsIconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.statsValue}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </Animated.View>
  );
});

// Mobile components
const HomeHeader = memo(function HomeHeader({
  userName,
  onLogout,
}: {
  userName: string;
  onLogout: () => void;
}) {
  return (
    <View style={styles.header}>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <View style={styles.headerRight}>
        <Text style={styles.greeting}>Hola, {userName}!</Text>
        <View style={styles.avatarSmall}>
          <Ionicons name="checkmark" size={16} color={COLORS.white} />
        </View>
        <Pressable
          style={styles.mobileLogoutButton}
          onPress={onLogout}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        </Pressable>
      </View>
    </View>
  );
});

const MotivationalBanner = memo(function MotivationalBanner({ message }: { message: string }) {
  return (
    <View style={styles.motivationalBanner}>
      <Ionicons name="shield-checkmark-outline" size={24} color={COLORS.primary} />
      <Text style={styles.motivationalText}>{message}</Text>
    </View>
  );
});

interface ActionCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

const ActionCard = memo(function ActionCard({ icon, title, subtitle, onPress }: ActionCardProps) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={[
        styles.actionCard,
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && styles.actionCardPressed,
      ]}
    >
      <View style={styles.actionIconContainer}>
        <Ionicons name={icon} size={26} color={COLORS.white} />
      </View>
      <View style={styles.actionTextContainer}>
        <Text style={styles.actionTitle}>{title}</Text>
        {subtitle && <Text style={styles.actionSubtitle}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward-outline" size={22} color={COLORS.white} style={styles.actionArrow} />
    </Pressable>
  );
});

interface QuickAccessButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

const QuickAccessButton = memo(function QuickAccessButton({ icon, label, onPress }: QuickAccessButtonProps) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={[
        styles.quickAccessButton,
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && NEUMORPHISM.pressed,
      ]}
    >
      <View style={styles.quickAccessIcon}>
        <Ionicons name={icon} size={26} color={COLORS.primary} />
      </View>
      <Text style={styles.quickAccessLabel}>{label}</Text>
    </Pressable>
  );
});

export default function HomeScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, logout } = useAuthStore();
  const media = useMedia();
  const terminology = getChildTerminology(user?.role);

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const result = await fetchAllChildren();
      if (result.error) {
        setError(result.error);
        return;
      }
      setChildren(result.children);
    } catch {
      setError('No se pudo cargar el dashboard. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const handleNewEvaluation = useCallback(() => {
    if (children.length === 0) {
      router.push('/(app)/(tabs)/children/new');
    } else {
      router.push('/(app)/(tabs)/evaluations/select-child');
    }
  }, [children.length]);

  const handleHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history' as Href);
  }, []);

  const handleEducation = useCallback(() => {
    router.push('/(app)/(tabs)/profile/education');
  }, []);

  const userName = user?.first_name || (terminology.isParent ? 'Familia' : 'Usuario');

  const handleLogout = useCallback(() => {
    logout();
    router.replace('/(auth)/login');
  }, [logout]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingCard}>
          <Spinner size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando tu dashboard...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <View style={styles.errorCard}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={COLORS.danger} />
          </View>
          <Text style={styles.errorTitle}>Algo salió mal</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => fetchData()}
            style={({ pressed }) => [
              styles.retryButton, 
              pressed && styles.retryButtonPressed,
            ]}
          >
            <Ionicons name="refresh" size={18} color={COLORS.white} />
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Web layout profesional
  if (isWeb && media.gtMd) {
    return (
      <ScrollView
        style={styles.webContainer}
        contentContainerStyle={styles.webContent}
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
        <WebHeader userName={userName} onLogout={handleLogout} />
        <WebHeroBanner />

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatsCard 
            icon="people" 
            value={String(children.length)} 
            label={`${terminology.pluralCapitalized} registrados`}
            color={COLORS.primary}
            delay={200}
          />
          <StatsCard 
            icon="analytics" 
            value="0" 
            label="Evaluaciones" 
            color={COLORS.info}
            delay={250}
          />
          <StatsCard 
            icon="checkmark-circle" 
            value="--" 
            label="Última evaluación" 
            color={COLORS.success}
            delay={300}
          />
          <StatsCard 
            icon="trending-up" 
            value="--" 
            label="Tendencia" 
            color={COLORS.warning}
            delay={350}
          />
        </View>

        {/* Acciones principales */}
        <SectionTitle 
          title="Acciones Principales" 
          subtitle={terminology.isParent ? 'Gestiona la salud de tu familia' : 'Gestiona el seguimiento de salud infantil'}
          delay={400}
        />
        <View style={styles.mainActionsGrid}>
          <DashboardCard
            icon="person-add"
            title={terminology.isParent ? 'Registrar Hijo/a' : 'Registrar Niño/a'}
            description={terminology.isParent
              ? 'Añade a tus hijos para realizar su seguimiento de salud preventivo.'
              : 'Registra niños para realizar su seguimiento de salud preventivo.'}
            onPress={handleAddChild}
            delay={450}
          />
          <DashboardCard
            icon="eye"
            title="Nueva Evaluación"
            description="Realiza un estudio preventivo. Fácil, rápido y sin dolor."
            onPress={handleNewEvaluation}
            variant="primary"
            delay={500}
          />
          <DashboardCard
            icon="document-text"
            title="Ver Historial"
            description={terminology.isParent
              ? 'Consulta todos los resultados anteriores de tus hijos.'
              : 'Consulta todos los resultados anteriores de los niños.'}
            onPress={handleHistory}
            delay={550}
          />
        </View>

        {/* Recursos educativos */}
        <SectionTitle 
          title="Recursos Educativos" 
          subtitle="Aprende sobre prevención y nutrición"
          delay={600}
        />
        <View style={styles.educationGrid}>
          <DashboardCard
            icon="nutrition"
            title="Guía de Alimentación"
            description={terminology.isParent
              ? 'Descubre qué alimentos ayudan a prevenir la anemia en tus hijos.'
              : 'Descubre qué alimentos ayudan a prevenir la anemia en niños.'}
            onPress={handleEducation}
            delay={650}
          />
          <DashboardCard
            icon="medkit"
            title="Síntomas y Señales"
            description="Identifica las señales tempranas y actúa con prevención."
            onPress={handleEducation}
            delay={700}
          />
        </View>
      </ScrollView>
    );
  }

  // Mobile layout
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
    >
      <HomeHeader userName={userName} onLogout={handleLogout} />
      <MotivationalBanner
        message={terminology.isParent
          ? 'Prevención es salud.\nMantén a tus hijos fuertes.'
          : 'Prevención es salud.\nProtege la salud de los niños.'}
      />

      <ActionCard
        icon="person-add-outline"
        title={terminology.isParent ? 'Registrar Hijo/a' : 'Registrar Niño/a'}
        onPress={handleAddChild}
      />

      <ActionCard
        icon="eye-outline"
        title="Nuevo Estudio Preventivo"
        subtitle="(Sin Pinchazo)"
        onPress={handleNewEvaluation}
      />

      <View style={styles.quickAccessRow}>
        <QuickAccessButton
          icon="clipboard-outline"
          label="Historial de Estudios"
          onPress={handleHistory}
        />
        <QuickAccessButton
          icon="book-outline"
          label="Consejos Educativos"
          onPress={handleEducation}
        />
        <QuickAccessButton
          icon="nutrition-outline"
          label="Recetas Saludables"
          onPress={handleEducation}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 24,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: 48,
    alignItems: 'center',
    gap: 16,
    ...Platform.select({
      web: {
        boxShadow: '8px 8px 16px rgba(0,0,0,0.08), -8px -8px 16px rgba(255,255,255,0.95)',
      },
    }),
  },
  loadingText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: 40,
    alignItems: 'center',
    maxWidth: 400,
    ...Platform.select({
      web: {
        boxShadow: '8px 8px 16px rgba(0,0,0,0.08), -8px -8px 16px rgba(255,255,255,0.95)',
      },
    }),
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.primary,
  },
  retryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },

  // Mobile Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 120,
    height: 50,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greeting: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  avatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileLogoutButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Motivational Banner
  motivationalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    ...Platform.select({
      web: {
        boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.04), inset -2px -2px 4px rgba(255,255,255,0.6)',
      },
    }),
  },
  motivationalText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
    lineHeight: 22,
  },

  // Mobile Action Cards
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: 18,
    marginBottom: 12,
  },
  actionCardPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextContainer: {
    flex: 1,
    marginLeft: 14,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  actionSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  actionArrow: {
    opacity: 0.7,
  },

  // Mobile Quick Access
  quickAccessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 12,
  },
  quickAccessButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  quickAccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickAccessLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },

  // Web Layout
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webContent: {
    paddingHorizontal: 48,
    paddingTop: 32,
    paddingBottom: 48,
    maxWidth: 1400,
    alignSelf: 'center',
    width: '100%',
  },

  // Web Header
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  webHeaderLeft: {
    flex: 1,
  },
  webWelcome: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  webWelcomeSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  webUserName: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  webHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  webLogoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.18)',
    ...Platform.select({
      web: {
        cursor: 'pointer',
        transition: 'all 0.2s ease-out',
      },
    }),
  },
  webLogoutButtonText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  webNotificationBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...Platform.select({
      web: {
        boxShadow: '4px 4px 8px rgba(0,0,0,0.06), -4px -4px 8px rgba(255,255,255,0.8)',
        transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      },
    }),
  },
  webNotificationBtnHover: {
    borderColor: COLORS.primary,
    ...Platform.select({
      web: {
        transform: 'translateY(-2px)',
        boxShadow: '6px 6px 12px rgba(0,0,0,0.08), -6px -6px 12px rgba(255,255,255,0.9)',
      },
    }),
  },
  webAvatarContainer: {
    position: 'relative',
  },
  webAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.neumorphBg,
    ...Platform.select({
      web: {
        boxShadow: '4px 4px 12px rgba(43, 139, 123, 0.25)',
      },
    }),
  },
  webAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.neumorphBg,
  },

  // Web Hero Banner
  webHeroBanner: {
    height: 280,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    marginBottom: 32,
    position: 'relative',
    ...Platform.select({
      web: {
        boxShadow: '12px 12px 24px rgba(0,0,0,0.1), -12px -12px 24px rgba(255,255,255,0.9)',
      },
    }),
  },
  webHeroImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  webHeroGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(43, 139, 123, 0.85)',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(43, 139, 123, 0.92) 0%, rgba(30, 107, 94, 0.88) 100%)',
      },
    }),
  },
  webHeroContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: 56,
  },
  webHeroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  webHeroBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
  webHeroTitle: {
    fontSize: 40,
    fontWeight: '700',
    color: COLORS.white,
    lineHeight: 52,
    letterSpacing: -0.5,
  },
  webHeroSubtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 16,
    letterSpacing: 0.2,
  },
  webHeroPattern: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 200,
    opacity: 0.1,
    ...Platform.select({
      web: {
        background: 'radial-gradient(circle at 80% 50%, rgba(255,255,255,0.3) 0%, transparent 60%)',
      },
    }),
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 40,
  },
  statsCard: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...Platform.select({
      web: {
        boxShadow: '6px 6px 12px rgba(0,0,0,0.06), -6px -6px 12px rgba(255,255,255,0.8)',
      },
    }),
  },
  statsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statsValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Section Header
  sectionHeader: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 6,
  },

  // Main Actions Grid
  mainActionsGrid: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 48,
  },

  // Education Grid
  educationGrid: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 32,
  },

  // Dashboard Cards
  dashboardCardWrapper: {
    flex: 1,
  },
  dashboardCard: {
    flex: 1,
    borderRadius: RADIUS.card,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 260,
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        transition: 'all 250ms cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
      },
    }),
  },
  dashboardCardDefault: {
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...Platform.select({
      web: {
        boxShadow: '8px 8px 16px rgba(0,0,0,0.08), -8px -8px 16px rgba(255,255,255,0.95)',
      },
    }),
  },
  dashboardCardPrimary: {
    backgroundColor: COLORS.primary,
    borderWidth: 0,
    ...Platform.select({
      web: {
        boxShadow: '8px 8px 24px rgba(43, 139, 123, 0.3)',
      },
    }),
  },
  dashboardCardHover: {
    ...Platform.select({
      web: {
        transform: 'translateY(-6px)',
      },
    }),
  },
  dashboardCardPressed: {
    opacity: 0.95,
  },

  // Dashboard Icon - Professional nested circles
  dashboardIconOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dashboardIconOuterDefault: {
    backgroundColor: COLORS.neumorphBg,
    ...Platform.select({
      web: {
        boxShadow: '4px 4px 8px rgba(0,0,0,0.06), -4px -4px 8px rgba(255,255,255,0.8)',
      },
    }),
  },
  dashboardIconOuterPrimary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  dashboardIconInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardIconInnerDefault: {
    backgroundColor: COLORS.white,
    ...Platform.select({
      web: {
        boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.04), inset -2px -2px 4px rgba(255,255,255,0.8)',
      },
    }),
  },
  dashboardIconInnerPrimary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  dashboardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  dashboardTitlePrimary: {
    color: COLORS.white,
  },
  dashboardDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  dashboardDescriptionPrimary: {
    color: 'rgba(255,255,255,0.85)',
  },
  dashboardArrow: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    ...Platform.select({
      web: {
        transition: 'all 200ms ease',
      },
    }),
  },
  dashboardArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashboardArrowCirclePrimary: {
    backgroundColor: COLORS.white,
  },
});
