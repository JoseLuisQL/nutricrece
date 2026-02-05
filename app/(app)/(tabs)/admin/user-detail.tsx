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
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import type { AdminUser, UserRole } from '@/types';

const ROLE_CONFIG: Record<UserRole, { label: string; color: string; bgColor: string; icon: keyof typeof Ionicons.glyphMap }> = {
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
  const isWeb = Platform.OS === 'web';
  
  return (
    <View style={styles.infoRow}>
      <View style={[
        styles.infoIconContainer, 
        { backgroundColor: iconBgColor },
        isWeb && WEB_NEUMORPHISM.raisedSoft,
      ]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
});

function AccessDenied() {
  const isWeb = Platform.OS === 'web';
  
  return (
    <View style={styles.accessDeniedContainer}>
      <View style={[
        styles.accessDeniedCard,
        isWeb && WEB_NEUMORPHISM.card,
      ]}>
        <View style={[styles.accessDeniedIconContainer, NEUMORPHISM.raisedSoft]}>
          <Ionicons name="lock-closed" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.accessDeniedTitle}>Acceso Restringido</Text>
        <Text style={styles.accessDeniedDescription}>
          Esta seccion esta disponible solo para administradores en la version web.
        </Text>
        <Pressable
          style={[styles.accessDeniedButton, isWeb && WEB_NEUMORPHISM.raised]}
          onPress={() => router.push('/(app)/(tabs)/home')}
        >
          <Text style={styles.accessDeniedButtonText}>Volver al Inicio</Text>
        </Pressable>
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Cargando usuario...</Text>
    </View>
  );
}

interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

function ErrorState({ error, onRetry }: ErrorStateProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <View style={styles.errorContainer}>
      <View style={[styles.errorIconContainer, NEUMORPHISM.raisedSoft]}>
        <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
      </View>
      <Text style={styles.errorText}>{error}</Text>
      <Pressable 
        style={[styles.retryButton, isWeb && WEB_NEUMORPHISM.raisedSoft]} 
        onPress={onRetry}
      >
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

  if (!isWebPlatform || !isAdmin) {
    return <AccessDenied />;
  }

  if (isLoading) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.loadingWrapper}>
          <LoadingState />
        </View>
      </View>
    );
  }

  if (error || !user) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.errorWrapper}>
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
        {/* Header */}
        <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
          <View style={styles.headerLeft}>
            <Pressable
              style={({ pressed }) => [
                styles.backButton, 
                pressed && styles.backButtonPressed,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
            </Pressable>
            <View style={[styles.headerIconContainer, NEUMORPHISM.raisedSoft]}>
              <Ionicons name="person" size={24} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.pageTitle}>Detalle de Usuario</Text>
              <Text style={styles.pageSubtitle}>ID: {user.id.slice(0, 8)}...</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            {!isDeleted && (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.editButton, 
                    pressed && styles.editButtonPressed,
                    isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
                  ]}
                  onPress={() => router.push(`/admin/edit-user?id=${user.id}`)}
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.info} />
                  <Text style={styles.editButtonText}>Editar</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.deleteButtonHeader,
                    pressed && styles.deleteButtonHeaderPressed,
                    isDeleting && styles.buttonDisabled,
                    isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
                  ]}
                  onPress={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color={COLORS.danger} />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                      <Text style={styles.deleteButtonHeaderText}>Eliminar</Text>
                    </>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </Animated.View>

        {/* Two Column Grid */}
        <View style={styles.webTwoColumnGrid}>
          {/* Left Column - Perfil */}
          <Animated.View 
            style={[styles.webCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
            entering={FadeInDown.delay(100).duration(400)}
            layout={Layout.springify()}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
                <Ionicons name="person-circle-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>Perfil</Text>
            </View>

            {/* Profile Avatar */}
            <View style={styles.profileSection}>
              <View style={[
                styles.avatarContainer, 
                isDeleted && styles.avatarContainerDeleted,
                NEUMORPHISM.raisedSoft,
              ]}>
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
            </View>

            {/* Role Badge */}
            <View style={[
              styles.roleBadgeLarge, 
              { backgroundColor: roleConfig.bgColor },
              isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
            ]}>
              <View style={[styles.roleIconLarge, { backgroundColor: roleConfig.color }]}>
                <Ionicons name={roleConfig.icon} size={24} color={COLORS.white} />
              </View>
              <View style={styles.roleInfo}>
                <Text style={[styles.roleLabelLarge, { color: roleConfig.color }]}>{roleConfig.label}</Text>
                <Text style={styles.roleDescription}>Rol del usuario en el sistema</Text>
              </View>
            </View>
          </Animated.View>

          {/* Right Column - Info de Cuenta */}
          <Animated.View 
            style={[styles.webCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
            entering={FadeInDown.delay(200).duration(400)}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
                <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>Informacion de la Cuenta</Text>
            </View>

            <View style={[styles.infoCard, isWebPlatform && WEB_NEUMORPHISM.pressed]}>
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

            {/* Deleted Info if applicable */}
            {isDeleted && user.deleted_at && (
              <View style={[styles.deletedCard, isWebPlatform && WEB_NEUMORPHISM.pressed]}>
                <View style={[styles.deletedIconContainer, NEUMORPHISM.raisedSoft]}>
                  <Ionicons name="trash" size={24} color={COLORS.danger} />
                </View>
                <View style={styles.deletedInfo}>
                  <Text style={styles.deletedTitle}>Usuario Eliminado</Text>
                  <Text style={styles.deletedDate}>
                    Eliminado el {formatDateTime(user.deleted_at)}
                  </Text>
                </View>
              </View>
            )}
          </Animated.View>
        </View>

        {/* Consent Card - Full Width */}
        <Animated.View 
          style={[styles.webFullWidthCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
          entering={FadeInDown.delay(300).duration(400)}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.cardTitle}>Consentimiento y Privacidad</Text>
          </View>

          <View style={styles.consentGrid}>
            <View style={[styles.consentItem, isWebPlatform && WEB_NEUMORPHISM.raisedSoft]}>
              <View style={[
                styles.consentIconContainer,
                { backgroundColor: user.consent_given ? COLORS.successLight : COLORS.dangerLight }
              ]}>
                <Ionicons
                  name={user.consent_given ? 'checkmark-circle' : 'close-circle'}
                  size={24}
                  color={user.consent_given ? COLORS.success : COLORS.danger}
                />
              </View>
              <View>
                <Text style={styles.consentLabel}>Consentimiento GDPR</Text>
                <Text style={[
                  styles.consentValue,
                  { color: user.consent_given ? COLORS.success : COLORS.danger }
                ]}>
                  {user.consent_given ? 'Otorgado' : 'No otorgado'}
                </Text>
              </View>
            </View>

            {user.consent_date && (
              <View style={[styles.consentItem, isWebPlatform && WEB_NEUMORPHISM.raisedSoft]}>
                <View style={[styles.consentIconContainer, { backgroundColor: COLORS.successLight }]}>
                  <Ionicons name="document-text-outline" size={24} color={COLORS.success} />
                </View>
                <View>
                  <Text style={styles.consentLabel}>Fecha de Consentimiento</Text>
                  <Text style={styles.consentValue}>{formatDate(user.consent_date)}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Info Note */}
          <View style={[styles.infoNote, isWebPlatform && WEB_NEUMORPHISM.pressed]}>
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.infoNoteText}>
              Los usuarios eliminados se mantienen en el sistema por razones de auditoria y pueden ser vistos activando el filtro "Incluir eliminados" en la lista de usuarios.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const webStyles = Platform.OS === 'web' ? {
  transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  cursor: 'pointer' as const,
} : {};

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    padding: SPACING.xl,
  },
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.6)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...webStyles,
  },
  backButtonPressed: {
    backgroundColor: COLORS.gray100,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: COLORS.info,
    ...webStyles,
  },
  editButtonPressed: {
    backgroundColor: COLORS.info,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.info,
  },
  deleteButtonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: COLORS.danger,
    ...webStyles,
  },
  deleteButtonHeaderPressed: {
    backgroundColor: COLORS.danger,
  },
  deleteButtonHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  webTwoColumnGrid: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  webCard: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webFullWidthCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.4)',
  },
  cardIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
    fontSize: 22,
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
    marginBottom: SPACING.sm,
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
  roleBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  roleIconLarge: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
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
  infoCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
    backgroundColor: 'rgba(255,255,255,0.4)',
    marginHorizontal: SPACING.md,
  },
  deletedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deletedIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
  consentGrid: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  consentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  consentIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  consentValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  loadingWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: SPACING.md,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.neumorphBg,
    ...webStyles,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  accessDeniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxxl,
    backgroundColor: COLORS.neumorphBg,
  },
  accessDeniedCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: 48,
    alignItems: 'center',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  accessDeniedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  accessDeniedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  accessDeniedDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.xl,
  },
  accessDeniedButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    ...webStyles,
  },
  accessDeniedButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
