import { useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { getUser, deleteUser } from '@services/userService';
import type { AdminUser, UserRole } from '@/types';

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
  success: '#10B981',
  successLight: '#D1FAE5',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
};

const ROLE_CONFIG: Record<UserRole, { label: string; color: string; bgColor: string; icon: string }> = {
  admin: { label: 'Administrador', color: COLORS.purple, bgColor: COLORS.purpleLight, icon: 'shield' },
  parent: { label: 'Padre/Madre', color: COLORS.primary, bgColor: COLORS.primaryLight, icon: 'people' },
  health_tech: { label: 'Tecnico de Salud', color: COLORS.info, bgColor: COLORS.infoLight, icon: 'medical' },
  nutritionist: { label: 'Nutricionista', color: COLORS.success, bgColor: COLORS.successLight, icon: 'nutrition' },
  researcher: { label: 'Investigador', color: COLORS.warning, bgColor: COLORS.warningLight, icon: 'flask' },
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Web Header Component
interface WebHeaderProps {
  title: string;
  subtitle: string;
}

const WebHeader = memo(function WebHeader({ title, subtitle }: WebHeaderProps) {
  return (
    <View style={styles.webHeaderRow}>
      <Pressable
        style={({ pressed }) => [styles.webBackButton, pressed && styles.webBackButtonPressed]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
      </Pressable>
      <View style={styles.webHeaderText}>
        <Text style={styles.webTitle}>{title}</Text>
        <Text style={styles.webSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
});

// Status Badge Component
interface StatusBadgeProps {
  isActive: boolean;
  isDeleted: boolean;
}

const StatusBadge = memo(function StatusBadge({ isActive, isDeleted }: StatusBadgeProps) {
  if (isDeleted) {
    return (
      <View style={[styles.statusBadge, { backgroundColor: COLORS.dangerLight }]}>
        <View style={[styles.statusDot, { backgroundColor: COLORS.danger }]} />
        <Text style={[styles.statusText, { color: COLORS.danger }]}>Eliminado</Text>
      </View>
    );
  }
  if (isActive) {
    return (
      <View style={[styles.statusBadge, { backgroundColor: COLORS.successLight }]}>
        <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
        <Text style={[styles.statusText, { color: COLORS.success }]}>Activo</Text>
      </View>
    );
  }
  return (
    <View style={[styles.statusBadge, { backgroundColor: COLORS.warningLight }]}>
      <View style={[styles.statusDot, { backgroundColor: COLORS.warning }]} />
      <Text style={[styles.statusText, { color: COLORS.warning }]}>Inactivo</Text>
    </View>
  );
});

// Info Row Component
interface InfoRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  iconColor?: string;
  iconBgColor?: string;
}

const InfoRow = memo(function InfoRow({
  icon,
  label,
  value,
  iconColor = COLORS.primary,
  iconBgColor = COLORS.primaryLight
}: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIconContainer, { backgroundColor: iconBgColor }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
});

// Access Denied Component
function AccessDenied() {
  return (
    <View style={styles.accessDeniedContainer}>
      <View style={styles.accessDeniedCard}>
        <View style={styles.accessDeniedIconContainer}>
          <Ionicons name="lock-closed" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.accessDeniedTitle}>Acceso Restringido</Text>
        <Text style={styles.accessDeniedDescription}>
          Esta seccion esta disponible solo para administradores en la version web.
        </Text>
        <Pressable
          style={styles.accessDeniedButton}
          onPress={() => router.push('/(app)/(tabs)/home')}
        >
          <Text style={styles.accessDeniedButtonText}>Volver al Inicio</Text>
        </Pressable>
      </View>
    </View>
  );
}

// Loading Component
function LoadingState() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Cargando usuario...</Text>
    </View>
  );
}

// Error Component
interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.errorContainer}>
      <View style={styles.errorIconContainer}>
        <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
      </View>
      <Text style={styles.errorText}>{error}</Text>
      <Pressable style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryButtonText}>Reintentar</Text>
      </Pressable>
    </View>
  );
}

export default function UserDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user: currentUser } = useAuthStore();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const isWebPlatform = Platform.OS === 'web';

  const fetchUser = useCallback(async () => {
    if (!token || !id) return;

    setIsLoading(true);
    setError(null);

    try {
      const userData = await getUser(token, id);
      setUser(userData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el usuario');
    } finally {
      setIsLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleDelete = () => {
    if (!user) return;

    Alert.alert(
      'Eliminar Usuario',
      `¿Estas seguro de que deseas eliminar a ${user.first_name} ${user.last_name}?\n\nEsta accion no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            const result = await deleteUser(token!, user.id);
            setIsDeleting(false);

            if (result.success) {
              Alert.alert(
                'Usuario Eliminado',
                'El usuario ha sido eliminado correctamente.',
                [{ text: 'OK', onPress: () => router.back() }]
              );
            } else {
              Alert.alert('Error', result.error || 'No se pudo eliminar el usuario.');
            }
          },
        },
      ]
    );
  };

  // Show access denied for non-admin or non-web
  if (!isWebPlatform || !isAdmin) {
    return <AccessDenied />;
  }

  if (isLoading) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webCard}>
          <LoadingState />
        </View>
      </View>
    );
  }

  if (error || !user) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webCard}>
          <WebHeader title="Detalle de Usuario" subtitle="Error al cargar" />
          <ErrorState error={error || 'Usuario no encontrado'} onRetry={fetchUser} />
        </View>
      </View>
    );
  }

  const roleConfig = ROLE_CONFIG[user.role];
  const initials = `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase();
  const isDeleted = user.deleted_at !== null;

  return (
    <View style={styles.webContainer}>
      <ScrollView
        contentContainerStyle={styles.webScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
          {/* Header */}
          <WebHeader
            title="Detalle de Usuario"
            subtitle={`ID: ${user.id.slice(0, 8)}...`}
          />

          {/* User Avatar and Name */}
          <Animated.View
            style={styles.profileSection}
            entering={FadeInDown.delay(100).duration(400)}
            layout={Layout.springify()}
          >
            <View style={[styles.avatarContainer, isDeleted && styles.avatarContainerDeleted]}>
              <View style={[styles.avatarInner, isDeleted && styles.avatarInnerDeleted]}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            </View>
            <Text style={[styles.userName, isDeleted && styles.userNameDeleted]}>
              {user.first_name} {user.last_name}
            </Text>
            <Text style={styles.userEmail}>{user.email}</Text>
            <View style={styles.statusContainer}>
              <StatusBadge isActive={user.is_active} isDeleted={isDeleted} />
            </View>
          </Animated.View>

          {/* Role Badge */}
          <Animated.View
            style={styles.roleSection}
            entering={FadeInDown.delay(150).duration(400)}
          >
            <View style={[styles.roleBadgeLarge, { backgroundColor: roleConfig.bgColor }]}>
              <View style={[styles.roleIconLarge, { backgroundColor: roleConfig.color }]}>
                <Ionicons name={roleConfig.icon as keyof typeof Ionicons.glyphMap} size={24} color={COLORS.white} />
              </View>
              <View style={styles.roleInfo}>
                <Text style={[styles.roleLabelLarge, { color: roleConfig.color }]}>{roleConfig.label}</Text>
                <Text style={styles.roleDescription}>Rol del usuario en el sistema</Text>
              </View>
            </View>
          </Animated.View>

          {/* User Information */}
          <Animated.View
            style={styles.infoSection}
            entering={FadeInDown.delay(200).duration(400)}
          >
            <Text style={styles.sectionTitle}>Informacion de la Cuenta</Text>
            <View style={styles.infoCard}>
              <InfoRow
                icon="calendar-outline"
                label="Fecha de Registro"
                value={formatDate(user.created_at)}
                iconColor={COLORS.info}
                iconBgColor={COLORS.infoLight}
              />
              <View style={styles.divider} />
              <InfoRow
                icon="time-outline"
                label="Ultimo Acceso"
                value={user.last_login ? formatDateTime(user.last_login) : 'Nunca'}
                iconColor={COLORS.primary}
                iconBgColor={COLORS.primaryLight}
              />
              <View style={styles.divider} />
              <InfoRow
                icon="refresh-outline"
                label="Ultima Actualizacion"
                value={formatDateTime(user.updated_at)}
                iconColor={COLORS.warning}
                iconBgColor={COLORS.warningLight}
              />
            </View>
          </Animated.View>

          {/* Consent Information */}
          <Animated.View
            style={styles.infoSection}
            entering={FadeInDown.delay(250).duration(400)}
          >
            <Text style={styles.sectionTitle}>Consentimiento y Privacidad</Text>
            <View style={styles.infoCard}>
              <InfoRow
                icon={user.consent_given ? 'checkmark-circle' : 'close-circle'}
                label="Consentimiento GDPR"
                value={user.consent_given ? 'Otorgado' : 'No otorgado'}
                iconColor={user.consent_given ? COLORS.success : COLORS.danger}
                iconBgColor={user.consent_given ? COLORS.successLight : COLORS.dangerLight}
              />
              {user.consent_date && (
                <>
                  <View style={styles.divider} />
                  <InfoRow
                    icon="document-text-outline"
                    label="Fecha de Consentimiento"
                    value={formatDate(user.consent_date)}
                    iconColor={COLORS.success}
                    iconBgColor={COLORS.successLight}
                  />
                </>
              )}
            </View>
          </Animated.View>

          {/* Deleted Information */}
          {isDeleted && user.deleted_at && (
            <Animated.View
              style={styles.deletedSection}
              entering={FadeInDown.delay(300).duration(400)}
            >
              <View style={styles.deletedCard}>
                <View style={styles.deletedIconContainer}>
                  <Ionicons name="trash" size={24} color={COLORS.danger} />
                </View>
                <View style={styles.deletedInfo}>
                  <Text style={styles.deletedTitle}>Usuario Eliminado</Text>
                  <Text style={styles.deletedDate}>
                    Eliminado el {formatDateTime(user.deleted_at)}
                  </Text>
                </View>
              </View>
            </Animated.View>
          )}

          {/* Action Buttons */}
          <Animated.View
            style={styles.buttonContainer}
            entering={FadeInDown.delay(350).duration(400)}
          >
            <Pressable
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
              <Text style={styles.backButtonText}>Volver a la Lista</Text>
            </Pressable>

            {!isDeleted && (
              <Pressable
                style={({ pressed }) => [styles.editButton, pressed && styles.editButtonPressed]}
                onPress={() => router.push(`/admin/edit-user?id=${user.id}`)}
              >
                <Ionicons name="create-outline" size={20} color={COLORS.info} />
                <Text style={styles.editButtonText}>Editar Usuario</Text>
              </Pressable>
            )}

            {!isDeleted && (
              <Pressable
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.deleteButtonPressed,
                  isDeleting && styles.buttonDisabled,
                ]}
                onPress={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={COLORS.danger} />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                    <Text style={styles.deleteButtonText}>Eliminar Usuario</Text>
                  </>
                )}
              </Pressable>
            )}
          </Animated.View>

          {/* Info Note */}
          <Animated.View
            entering={FadeIn.delay(400).duration(400)}
            style={styles.infoNote}
          >
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.infoNoteText}>
              Los usuarios eliminados se mantienen en el sistema por razones de auditoria y pueden ser vistos activando el filtro "Incluir eliminados" en la lista de usuarios.
            </Text>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Web Layout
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
    maxWidth: 640,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  webBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.grayLight,
    marginRight: 16,
  },
  webBackButtonPressed: {
    backgroundColor: COLORS.border,
  },
  webHeaderText: {
    flex: 1,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },

  // Profile Section
  profileSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarContainerDeleted: {
    backgroundColor: COLORS.grayLight,
  },
  avatarInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInnerDeleted: {
    backgroundColor: COLORS.gray,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  userNameDeleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  userEmail: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Role Section
  roleSection: {
    marginBottom: 24,
  },
  roleBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  roleIconLarge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
  },
  roleLabelLarge: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  roleDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Info Section
  infoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },

  // Deleted Section
  deletedSection: {
    marginBottom: 24,
  },
  deletedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 16,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deletedIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deletedInfo: {
    flex: 1,
  },
  deletedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.danger,
    marginBottom: 2,
  },
  deletedDate: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Button Container
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  backButtonPressed: {
    backgroundColor: COLORS.primary,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.infoLight,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    borderWidth: 2,
    borderColor: COLORS.info,
  },
  editButtonPressed: {
    backgroundColor: COLORS.info,
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.info,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    borderWidth: 2,
    borderColor: COLORS.danger,
  },
  deleteButtonPressed: {
    backgroundColor: COLORS.danger,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.danger,
  },
  buttonDisabled: {
    opacity: 0.7,
  },

  // Info Note
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Loading State
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Error State
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: 16,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // Access Denied
  accessDeniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: COLORS.primaryLight,
  },
  accessDeniedCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 48,
    alignItems: 'center',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  accessDeniedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  accessDeniedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  accessDeniedDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  accessDeniedButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
  },
  accessDeniedButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
