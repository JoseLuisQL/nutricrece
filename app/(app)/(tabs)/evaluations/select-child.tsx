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
  StatusBar,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';
import type { Child, ChildrenListResponse } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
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
          {age} {age === 1 ? 'ano' : 'anos'} {isMale ? 'Nino' : 'Nina'}
        </Text>
      </View>
      <View style={styles.selectIndicator}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
      </View>
    </Pressable>
  );
});

// Empty State Component
interface EmptyStateProps {
  onAddChild: () => void;
}

const EmptyState = memo(function EmptyState({ onAddChild }: EmptyStateProps) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="people-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>No hay ninos registrados</Text>
      <Text style={styles.emptySubtitle}>
        Para realizar una evaluacion, primero debes registrar un nino.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.emptyButton, pressed && styles.emptyButtonPressed]}
        onPress={onAddChild}
      >
        <Ionicons name="add" size={20} color={COLORS.white} />
        <Text style={styles.emptyButtonText}>Agregar Nino</Text>
      </Pressable>
    </View>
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
      const childrenWithConsent = data.children.filter(child => child.consent_given);
      setChildren(childrenWithConsent);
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

  // Content renderer
  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.centerContent}>
          <Spinner size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContent}>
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

    if (children.length === 0) {
      return <EmptyState onAddChild={handleAddChild} />;
    }

    return (
      <>
        <Text style={styles.title}>Selecciona un</Text>
        <Text style={styles.subtitle}>nino para evaluar</Text>

        <View style={styles.childrenList}>
          {children.map((child) => (
            <ChildCard
              key={child.id}
              child={child}
              onPress={() => handleSelectChild(child.id)}
            />
          ))}
        </View>

        <View style={styles.infoNote}>
          <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Solo se muestran los ninos con consentimiento activo
          </Text>
        </View>
      </>
    );
  };

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {/* Left side - Content */}
        <ScrollView 
          style={styles.webFormSection}
          contentContainerStyle={styles.webFormScrollContent}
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
          <View style={styles.webFormWrapper}>
            {/* Back Button */}
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color="#64748B" />
              <Text style={styles.webBackText}>Evaluaciones</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.webTitle}>Selecciona un nino</Text>
            <Text style={styles.webSubtitle}>
              Elige cual de tus hijos sera evaluado
            </Text>

            {/* Loading/Error/Content */}
            {isLoading ? (
              <View style={styles.webCenterContent}>
                <Spinner size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Cargando...</Text>
              </View>
            ) : error ? (
              <View style={styles.webCenterContent}>
                <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
                <Pressable
                  style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
                  onPress={() => fetchChildren()}
                >
                  <Text style={styles.retryButtonText}>Reintentar</Text>
                </Pressable>
              </View>
            ) : children.length === 0 ? (
              <View style={styles.webEmptyState}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons name="people-outline" size={40} color={COLORS.primary} />
                </View>
                <Text style={styles.webEmptyTitle}>No hay ninos registrados</Text>
                <Text style={styles.webEmptySubtitle}>
                  Para realizar una evaluacion, primero debes registrar un nino.
                </Text>
                <Pressable
                  style={({ pressed }) => [styles.webAddButton, pressed && styles.webAddButtonPressed]}
                  onPress={handleAddChild}
                >
                  <Ionicons name="add" size={18} color={COLORS.white} />
                  <Text style={styles.webAddButtonText}>Agregar Nino</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Children List */}
                <View style={styles.webChildrenList}>
                  {children.map((child) => {
                    const age = calculateAge(child.birth_date);
                    const isMale = child.gender === 'male';
                    return (
                      <Pressable
                        key={child.id}
                        style={({ pressed }) => [
                          styles.webChildCard,
                          pressed && styles.webChildCardPressed,
                        ]}
                        onPress={() => handleSelectChild(child.id)}
                      >
                        <View style={[styles.webAvatar, { backgroundColor: isMale ? COLORS.male : COLORS.female }]}>
                          <Ionicons name={isMale ? 'male' : 'female'} size={20} color={COLORS.white} />
                        </View>
                        <View style={styles.webChildInfo}>
                          <Text style={styles.webChildName}>{child.name}</Text>
                          <Text style={styles.webChildDetails}>
                            {age} {age === 1 ? 'ano' : 'anos'} {isMale ? 'Nino' : 'Nina'}
                          </Text>
                        </View>
                        <View style={styles.webSelectButton}>
                          <Text style={styles.webSelectButtonText}>Seleccionar</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Add Child Link */}
                <Pressable
                  style={({ pressed }) => [styles.webAddChildLink, pressed && { opacity: 0.7 }]}
                  onPress={handleAddChild}
                >
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.webAddChildLinkText}>Agregar otro nino</Text>
                </Pressable>
              </>
            )}

            {/* Disclaimer */}
            <Text style={styles.webDisclaimer}>
              Solo se muestran los ninos con consentimiento activo para evaluaciones.
            </Text>
          </View>
        </ScrollView>

        {/* Right side - Illustration */}
        <View style={styles.webImageSection}>
          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.familyImage}
            resizeMode="cover"
          />
          <View style={styles.webImageGradient} />
          <View style={styles.webImageContent}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.webImageLogo}
              resizeMode="contain"
            />
            <Text style={styles.webImageTagline}>
              Cuidando la nutricion de tus pequenos
            </Text>
          </View>
        </View>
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
        <View style={styles.contentCard}>
          {renderContent()}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
  },
  
  // Header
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

  // Content Card
  contentCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: -24,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 32,
    minHeight: 300,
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

  // Center Content (loading/error)
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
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

  // Children List
  childrenList: {
    gap: 12,
    marginBottom: 20,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 14,
  },
  childCardPressed: {
    backgroundColor: '#D1EDE5',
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

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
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
    backgroundColor: COLORS.primaryDark,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Info Note
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Web Styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webFormSection: {
    flex: 1,
    maxWidth: 520,
    minWidth: 360,
    backgroundColor: COLORS.white,
  },
  webFormScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 64,
    paddingVertical: 48,
  },
  webFormWrapper: {
    width: '100%',
    maxWidth: 400,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 40,
    alignSelf: 'flex-start',
  },
  webBackText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  webTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 32,
  },
  webCenterContent: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 16,
  },
  webEmptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  webEmptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webEmptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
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
    backgroundColor: COLORS.primaryDark,
  },
  webAddButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.white,
  },
  webChildrenList: {
    gap: 12,
    marginBottom: 24,
  },
  webChildCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
  },
  webChildCardPressed: {
    backgroundColor: '#F9FAFB',
    borderColor: COLORS.primary,
  },
  webAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webChildInfo: {
    flex: 1,
    marginLeft: 14,
  },
  webChildName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  webChildDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  webSelectButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: COLORS.primaryLight,
  },
  webSelectButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  webAddChildLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 24,
  },
  webAddChildLinkText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.primary,
  },
  webDisclaimer: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  webImageSection: {
    flex: 1,
    position: 'relative',
    display: 'flex',
  },
  webImageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  webImageContent: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    zIndex: 2,
  },
  webImageLogo: {
    width: 160,
    height: 64,
    marginBottom: 8,
  },
  webImageTagline: {
    fontSize: 16,
    color: COLORS.white,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  familyImage: {
    width: '100%',
    height: '100%',
  },
});
