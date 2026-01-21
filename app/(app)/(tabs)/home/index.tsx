import { useState, useEffect, useCallback, memo } from 'react';
import { ScrollView, RefreshControl, StyleSheet, View, Pressable, Platform, Image } from 'react-native';
import { router, useFocusEffect, Href } from 'expo-router';
import { Text, Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';
import type {
  Child,
  ChildrenListResponse,
} from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryHover: '#247A6B',
  primaryLight: '#B8E0D4',
  background: '#E8F5F0',
  backgroundGradient: '#D4EDE5',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
};

// Header con logo y saludo
const HomeHeader = memo(function HomeHeader({ userName }: { userName: string }) {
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
      </View>
    </View>
  );
});

// Banner motivacional
const MotivationalBanner = memo(function MotivationalBanner() {
  return (
    <View style={styles.motivationalBanner}>
      <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
      <Text style={styles.motivationalText}>
        Prevencion es salud.{'\n'}Manten a tus hijos fuertes.
      </Text>
    </View>
  );
});

// Card de accion principal
interface ActionCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

const ActionCard = memo(function ActionCard({ icon, title, subtitle, onPress }: ActionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionCard, pressed && styles.actionCardPressed]}
    >
      <View style={styles.actionIconContainer}>
        <Ionicons name={icon} size={28} color={COLORS.white} />
      </View>
      <View style={styles.actionTextContainer}>
        <Text style={styles.actionTitle}>{title}</Text>
        {subtitle && <Text style={styles.actionSubtitle}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={24} color={COLORS.white} style={styles.actionArrow} />
    </Pressable>
  );
});

// Boton circular de acceso rapido
interface QuickAccessButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

const QuickAccessButton = memo(function QuickAccessButton({ icon, label, onPress }: QuickAccessButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickAccessButton, pressed && styles.quickAccessButtonPressed]}
    >
      <View style={styles.quickAccessIcon}>
        <Ionicons name={icon} size={28} color={COLORS.primary} />
      </View>
      <Text style={styles.quickAccessLabel}>{label}</Text>
    </Pressable>
  );
});

// Card de acceso rapido para web
interface WebAccessCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
}

const WebAccessCard = memo(function WebAccessCard({ icon, title, description, onPress, variant = 'primary' }: WebAccessCardProps) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.webAccessCard,
        isPrimary ? styles.webAccessCardPrimary : styles.webAccessCardSecondary,
        pressed && styles.webAccessCardPressed,
      ]}
    >
      <View style={[styles.webAccessIconContainer, isPrimary ? styles.webAccessIconPrimary : styles.webAccessIconSecondary]}>
        <Ionicons name={icon} size={32} color={isPrimary ? COLORS.white : COLORS.primary} />
      </View>
      <Text style={[styles.webAccessTitle, isPrimary && styles.webAccessTitlePrimary]}>{title}</Text>
      <Text style={[styles.webAccessDescription, isPrimary && styles.webAccessDescriptionPrimary]}>{description}</Text>
    </Pressable>
  );
});

// Sidebar de navegacion web
const WebSidebar = memo(function WebSidebar() {
  return (
    <View style={styles.webSidebar}>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.webSidebarLogo}
        resizeMode="contain"
      />
      <View style={styles.webNavItems}>
        <Pressable style={[styles.webNavItem, styles.webNavItemActive]}>
          <Ionicons name="home" size={20} color={COLORS.primary} />
          <Text style={[styles.webNavLabel, styles.webNavLabelActive]}>Inicio</Text>
        </Pressable>
        <Pressable style={styles.webNavItem} onPress={() => router.push('/(app)/(tabs)/children')}>
          <Ionicons name="people-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.webNavLabel}>Mis Ninos</Text>
        </Pressable>
        <Pressable style={styles.webNavItem} onPress={() => router.push('/(app)/(tabs)/history' as Href)}>
          <Ionicons name="document-text-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.webNavLabel}>Resultados</Text>
        </Pressable>
        <Pressable style={styles.webNavItem} onPress={() => router.push('/(app)/(tabs)/profile/education')}>
          <Ionicons name="book-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.webNavLabel}>Educacion</Text>
        </Pressable>
        <Pressable style={styles.webNavItem}>
          <Ionicons name="restaurant-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.webNavLabel}>Recetas</Text>
        </Pressable>
        <Pressable style={styles.webNavItem} onPress={() => router.push('/(app)/(tabs)/profile')}>
          <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.webNavLabel}>Configuracion</Text>
        </Pressable>
      </View>
    </View>
  );
});

// Banner hero para web
const WebHeroBanner = memo(function WebHeroBanner() {
  return (
    <View style={styles.webHeroBanner}>
      <Image
        source={require('../../../../assets/images/ilustracion_familia.png')}
        style={styles.webHeroImage}
        resizeMode="cover"
      />
      <View style={styles.webHeroOverlay}>
        <Text style={styles.webHeroTitle}>NutriCrece: Tu aliado{'\n'}para un futuro saludable.</Text>
      </View>
    </View>
  );
});

export default function HomeScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token, user } = useAuthStore();
  const media = useMedia();

  const fetchData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const childrenResponse = await fetch(`${API_BASE_URL}/api/v1/children`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!childrenResponse.ok) {
        if (childrenResponse.status === 401) {
          setError('Tu sesion ha expirado. Por favor, inicia sesion nuevamente.');
          return;
        }
        throw new Error('Error al cargar los datos');
      }

      const childrenData: ChildrenListResponse = await childrenResponse.json();
      setChildren(childrenData.children);
    } catch (_err) {
      setError('No se pudo cargar el dashboard. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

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

  const userName = user?.first_name || 'Familia';

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable
          onPress={() => fetchData()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
        >
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  // Web layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <WebSidebar />
        <ScrollView
          style={styles.webMainContent}
          contentContainerStyle={styles.webMainContentInner}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={styles.webHeader}>
            <Text style={styles.webWelcome}>Bienvenido a NutriCrece</Text>
            <View style={styles.webHeaderRight}>
              <Ionicons name="notifications-outline" size={24} color={COLORS.textSecondary} />
              <View style={styles.webAvatar}>
                <Ionicons name="person" size={20} color={COLORS.white} />
              </View>
            </View>
          </View>

          <WebHeroBanner />

          <Text style={styles.webSectionTitle}>Accesos Rapidos</Text>
          <View style={styles.webAccessGrid}>
            <WebAccessCard
              icon="person-add"
              title="Registrar Nuevo Nino/a"
              description="Anade a tus hijos para su seguimiento."
              onPress={handleAddChild}
              variant="secondary"
            />
            <WebAccessCard
              icon="eye"
              title="Realizar Estudio Preventivo"
              description="Facil, rapido y sin dolor. Desde casa."
              onPress={handleNewEvaluation}
              variant="primary"
            />
            <WebAccessCard
              icon="document-text"
              title="Consultar Historial"
              description="Revisa los resultados de tus hijos."
              onPress={handleHistory}
              variant="secondary"
            />
          </View>

          <Text style={styles.webSectionTitle}>Rincon Educativo</Text>
          <View style={styles.webEducationGrid}>
            <WebAccessCard
              icon="nutrition"
              title="Consejos para Prevenir la Anemia"
              description="Aprende que alimentos son clave."
              onPress={handleEducation}
              variant="secondary"
            />
            <WebAccessCard
              icon="medical"
              title="Guia de Sintomas Tempranos"
              description="Identifica las senales a tiempo."
              onPress={handleEducation}
              variant="secondary"
            />
          </View>
        </ScrollView>
      </View>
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
      <HomeHeader userName={userName} />
      
      <MotivationalBanner />

      <ActionCard
        icon="person-add"
        title="Registrar Nino/a"
        onPress={handleAddChild}
      />

      <ActionCard
        icon="eye"
        title="Nuevo Estudio Preventivo"
        subtitle="(Sin Pinchazo)"
        onPress={handleNewEvaluation}
      />

      <View style={styles.quickAccessRow}>
        <QuickAccessButton
          icon="clipboard"
          label="Historial de Estudios"
          onPress={handleHistory}
        />
        <QuickAccessButton
          icon="book"
          label="Consejos Educativos"
          onPress={handleEducation}
        />
        <QuickAccessButton
          icon="nutrition"
          label="Recetas Saludables"
          onPress={handleEducation}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 24,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  retryButtonPressed: {
    backgroundColor: COLORS.background,
  },
  retryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },

  // Header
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

  // Motivational Banner
  motivationalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  motivationalText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
    lineHeight: 22,
  },

  // Action Cards
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  actionCardPressed: {
    backgroundColor: COLORS.primaryHover,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextContainer: {
    flex: 1,
    marginLeft: 12,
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
    opacity: 0.8,
  },

  // Quick Access
  quickAccessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 12,
  },
  quickAccessButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  quickAccessButtonPressed: {
    backgroundColor: COLORS.background,
  },
  quickAccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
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
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },
  webSidebar: {
    width: 240,
    backgroundColor: COLORS.white,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  webSidebarLogo: {
    width: 140,
    height: 50,
    marginBottom: 32,
    alignSelf: 'center',
  },
  webNavItems: {
    gap: 4,
  },
  webNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 12,
  },
  webNavItemActive: {
    backgroundColor: COLORS.background,
  },
  webNavLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  webNavLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  webMainContent: {
    flex: 1,
  },
  webMainContentInner: {
    padding: 32,
  },
  webHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  webWelcome: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  webAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Web Hero Banner
  webHeroBanner: {
    height: 200,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 32,
    backgroundColor: COLORS.primary,
  },
  webHeroImage: {
    width: '100%',
    height: '100%',
  },
  webHeroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(43, 139, 123, 0.7)',
    justifyContent: 'center',
    paddingLeft: 32,
  },
  webHeroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
    lineHeight: 36,
  },

  // Web Section
  webSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  webAccessGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  webEducationGrid: {
    flexDirection: 'row',
    gap: 16,
  },

  // Web Access Cards
  webAccessCard: {
    flex: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  webAccessCardPrimary: {
    backgroundColor: COLORS.primary,
  },
  webAccessCardSecondary: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  webAccessCardPressed: {
    opacity: 0.9,
  },
  webAccessIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  webAccessIconPrimary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  webAccessIconSecondary: {
    backgroundColor: COLORS.primaryLight,
  },
  webAccessTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  webAccessTitlePrimary: {
    color: COLORS.white,
  },
  webAccessDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  webAccessDescriptionPrimary: {
    color: 'rgba(255,255,255,0.8)',
  },
});
