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
import { Input } from '@components/ui/Input';
import { getUser, updateUser } from '@services/userService';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import type { AdminUser, UserRole } from '@/types';

const ROLE_OPTIONS: { value: UserRole; label: string; description: string; color: string; bgColor: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  {
    value: 'admin',
    label: 'Administrador',
    description: 'Acceso completo al sistema',
    color: COLORS.purple,
    bgColor: COLORS.purpleLight,
    icon: 'shield',
  },
  {
    value: 'parent',
    label: 'Padre/Madre',
    description: 'Usuario padre o tutor',
    color: COLORS.primary,
    bgColor: COLORS.primaryLight,
    icon: 'people',
  },
  {
    value: 'health_tech',
    label: 'Tecnico de Salud',
    description: 'Realiza evaluaciones y gestiona pacientes',
    color: COLORS.info,
    bgColor: COLORS.infoLight,
    icon: 'medical',
  },
  {
    value: 'nutritionist',
    label: 'Nutricionista',
    description: 'Revisa evaluaciones y crea planes nutricionales',
    color: COLORS.success,
    bgColor: COLORS.successLight,
    icon: 'nutrition',
  },
  {
    value: 'researcher',
    label: 'Investigador',
    description: 'Acceso a datos anonimizados para estudios',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
    icon: 'flask',
  },
];

interface RoleCardProps {
  role: typeof ROLE_OPTIONS[0];
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

const RoleCard = memo(function RoleCard({ role, selected, onSelect, disabled }: RoleCardProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <Pressable
      style={({ pressed }) => [
        styles.roleCard,
        selected && styles.roleCardSelected,
        pressed && !disabled && styles.roleCardPressed,
        disabled && styles.roleCardDisabled,
        isWeb && (selected ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
      ]}
      onPress={onSelect}
      disabled={disabled}
    >
      <View style={styles.roleCardContent}>
        <View style={[styles.roleIconContainer, { backgroundColor: role.bgColor }]}>
          <Ionicons name={role.icon} size={20} color={role.color} />
        </View>
        <View style={styles.roleInfo}>
          <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>{role.label}</Text>
          <Text style={styles.roleDescription}>{role.description}</Text>
        </View>
        <View style={[styles.roleCheckbox, selected && styles.roleCheckboxSelected]}>
          {selected && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
        </View>
      </View>
    </Pressable>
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

interface PreviewCardProps {
  firstName: string;
  lastName: string;
  email: string;
  selectedRole: UserRole | null;
  isActive: boolean;
}

const PreviewCard = memo(function PreviewCard({ firstName, lastName, email, selectedRole, isActive }: PreviewCardProps) {
  const isWeb = Platform.OS === 'web';
  const role = ROLE_OPTIONS.find(r => r.value === selectedRole);
  const getInitials = () => {
    const firstInitial = firstName?.charAt(0) || '';
    const lastInitial = lastName?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  return (
    <View style={[styles.previewCard, isWeb && WEB_NEUMORPHISM.raisedSoft]}>
      <Text style={styles.previewLabel}>Vista previa del usuario</Text>
      <View style={styles.previewContent}>
        <View style={[styles.previewAvatarContainer, NEUMORPHISM.raisedSoft]}>
          <View style={styles.previewAvatarInner}>
            <Text style={styles.previewAvatarText}>{getInitials() || '??'}</Text>
          </View>
        </View>
        <View style={styles.previewInfo}>
          <Text style={styles.previewName}>
            {firstName.trim() || 'Nombre'} {lastName.trim() || 'Apellido'}
          </Text>
          <Text style={styles.previewEmail}>{email.trim() || 'correo@ejemplo.com'}</Text>
          <View style={styles.previewBadges}>
            {role && (
              <View style={[styles.previewRoleBadge, { backgroundColor: role.bgColor }]}>
                <Text style={[styles.previewRoleText, { color: role.color }]}>{role.label}</Text>
              </View>
            )}
            <View style={[styles.previewStatusBadge, { backgroundColor: isActive ? COLORS.successLight : COLORS.warningLight }]}>
              <View style={[styles.previewStatusDot, { backgroundColor: isActive ? COLORS.success : COLORS.warning }]} />
              <Text style={[styles.previewStatusText, { color: isActive ? COLORS.success : COLORS.warning }]}>
                {isActive ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
});

export default function EditUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user: currentUser } = useAuthStore();

  const isAdmin = currentUser?.role === 'admin';
  const isWebPlatform = Platform.OS === 'web';

  const [originalUser, setOriginalUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchUser = useCallback(async () => {
    if (!token || !id) return;

    setIsLoading(true);
    setLoadError(null);

    try {
      const userData = await getUser(token, id);
      setOriginalUser(userData);
      setEmail(userData.email);
      setFirstName(userData.first_name);
      setLastName(userData.last_name);
      setSelectedRole(userData.role);
      setIsActive(userData.is_active);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Error al cargar el usuario');
    } finally {
      setIsLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!email.trim()) {
      newErrors.email = 'El correo electronico es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Ingresa un correo electronico valido';
    }

    if (!firstName.trim()) {
      newErrors.firstName = 'El nombre es requerido';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'El apellido es requerido';
    }

    if (!selectedRole) {
      newErrors.role = 'Selecciona un rol para el usuario';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const hasChanges = (): boolean => {
    if (!originalUser) return false;
    return (
      email.trim() !== originalUser.email ||
      firstName.trim() !== originalUser.first_name ||
      lastName.trim() !== originalUser.last_name ||
      selectedRole !== originalUser.role ||
      isActive !== originalUser.is_active
    );
  };

  const handleSubmit = async () => {
    if (!validateForm() || !originalUser) return;

    if (currentUser?.id === originalUser.id && !isActive) {
      Alert.alert('Error', 'No puedes desactivar tu propia cuenta.');
      return;
    }

    setSaving(true);
    try {
      const updateData: {
        email?: string;
        first_name?: string;
        last_name?: string;
        role?: UserRole;
        is_active?: boolean;
      } = {};

      if (email.trim() !== originalUser.email) {
        updateData.email = email.trim();
      }
      if (firstName.trim() !== originalUser.first_name) {
        updateData.first_name = firstName.trim();
      }
      if (lastName.trim() !== originalUser.last_name) {
        updateData.last_name = lastName.trim();
      }
      if (selectedRole !== originalUser.role) {
        updateData.role = selectedRole!;
      }
      if (isActive !== originalUser.is_active) {
        updateData.is_active = isActive;
      }

      const result = await updateUser(token!, originalUser.id, updateData);

      if (result.success) {
        Alert.alert(
          'Usuario Actualizado',
          `Los datos de ${firstName} ${lastName} han sido actualizados correctamente.`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        if (result.error?.includes('already registered')) {
          setErrors({ email: 'Este correo ya esta registrado' });
        } else {
          Alert.alert('Error', result.error || 'Error al actualizar el usuario');
        }
      }
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (hasChanges()) {
      Alert.alert(
        'Cambios sin guardar',
        'Tienes cambios sin guardar. ¿Deseas salir sin guardar?',
        [
          { text: 'Continuar editando', style: 'cancel' },
          { text: 'Salir sin guardar', style: 'destructive', onPress: () => router.back() },
        ]
      );
    } else {
      router.back();
    }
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

  if (loadError || !originalUser) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.errorWrapper}>
          <ErrorState error={loadError || 'Usuario no encontrado'} onRetry={fetchUser} />
        </View>
      </View>
    );
  }

  const isDeleted = originalUser.deleted_at !== null;

  return (
    <View style={styles.webContainer}>
      <ScrollView
        contentContainerStyle={styles.webScrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
              <Ionicons name="create" size={24} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.pageTitle}>Editar Usuario</Text>
              <Text style={styles.pageSubtitle}>ID: {originalUser.id.slice(0, 8)}...</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [
                styles.cancelButton, 
                pressed && styles.cancelButtonPressed,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}
              onPress={handleCancel}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </Pressable>
            {!isDeleted && (
              <Pressable
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && styles.submitButtonPressed,
                  (saving || !hasChanges()) && styles.buttonDisabled,
                  isWebPlatform && WEB_NEUMORPHISM.raised,
                ]}
                onPress={handleSubmit}
                disabled={saving || !hasChanges()}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={18} color={COLORS.white} />
                    <Text style={styles.submitButtonText}>Guardar</Text>
                  </>
                )}
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* Deleted Warning */}
        {isDeleted && (
          <Animated.View
            entering={FadeInDown.delay(50).duration(400)}
            style={[styles.deletedWarning, isWebPlatform && WEB_NEUMORPHISM.pressed]}
          >
            <Ionicons name="warning" size={20} color={COLORS.danger} />
            <Text style={styles.deletedWarningText}>
              Este usuario ha sido eliminado. No es posible editarlo.
            </Text>
          </Animated.View>
        )}

        {/* Two Column Grid */}
        <View style={styles.webTwoColumnGrid}>
          {/* Left Column - Informacion Personal */}
          <Animated.View 
            style={[styles.webCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
            entering={FadeInDown.delay(100).duration(400)}
            layout={Layout.springify()}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
                <Ionicons name="person-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>Informacion Personal</Text>
            </View>

            <View style={styles.formRow}>
              <View style={styles.formHalf}>
                <Input
                  label="Nombre"
                  placeholder="Nombre del usuario"
                  value={firstName}
                  onChangeText={(text) => {
                    setFirstName(text);
                    if (errors.firstName) {
                      setErrors((prev) => ({ ...prev, firstName: '' }));
                    }
                  }}
                  errorMessage={errors.firstName}
                  fullWidth
                  editable={!isDeleted}
                />
              </View>
              <View style={styles.formHalf}>
                <Input
                  label="Apellido"
                  placeholder="Apellido del usuario"
                  value={lastName}
                  onChangeText={(text) => {
                    setLastName(text);
                    if (errors.lastName) {
                      setErrors((prev) => ({ ...prev, lastName: '' }));
                    }
                  }}
                  errorMessage={errors.lastName}
                  fullWidth
                  editable={!isDeleted}
                />
              </View>
            </View>

            <View style={styles.inputSpacer} />

            <Input
              label="Correo Electronico"
              placeholder="correo@ejemplo.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
              errorMessage={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              fullWidth
              editable={!isDeleted}
            />

            {/* Preview Card */}
            <View style={styles.previewSection}>
              <PreviewCard
                firstName={firstName}
                lastName={lastName}
                email={email}
                selectedRole={selectedRole}
                isActive={isActive}
              />
            </View>
          </Animated.View>

          {/* Right Column - Estado */}
          <Animated.View 
            style={[styles.webCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
            entering={FadeInDown.delay(200).duration(400)}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
                <Ionicons name="toggle-outline" size={20} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Estado de la Cuenta</Text>
                <Text style={styles.cardSubtitle}>Activa o desactiva el acceso del usuario</Text>
              </View>
            </View>

            <View style={styles.statusToggleContainer}>
              <Pressable
                style={({ pressed }) => [
                  styles.statusOption,
                  isActive && styles.statusOptionActive,
                  pressed && !isDeleted && styles.statusOptionPressed,
                  isWebPlatform && (isActive ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
                ]}
                onPress={() => !isDeleted && setIsActive(true)}
                disabled={isDeleted}
              >
                <View style={[styles.statusIconContainer, isActive && styles.statusIconContainerActive]}>
                  <Ionicons name="checkmark-circle" size={24} color={isActive ? COLORS.white : COLORS.success} />
                </View>
                <View style={styles.statusInfo}>
                  <Text style={[styles.statusLabel, isActive && styles.statusLabelActive]}>Activo</Text>
                  <Text style={styles.statusDescription}>El usuario puede acceder al sistema</Text>
                </View>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.statusOption,
                  !isActive && styles.statusOptionInactive,
                  pressed && !isDeleted && styles.statusOptionPressed,
                  isWebPlatform && (!isActive ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
                ]}
                onPress={() => !isDeleted && setIsActive(false)}
                disabled={isDeleted}
              >
                <View style={[styles.statusIconContainer, !isActive && styles.statusIconContainerInactive]}>
                  <Ionicons name="pause-circle" size={24} color={!isActive ? COLORS.white : COLORS.warning} />
                </View>
                <View style={styles.statusInfo}>
                  <Text style={[styles.statusLabel, !isActive && styles.statusLabelInactive]}>Inactivo</Text>
                  <Text style={styles.statusDescription}>Acceso deshabilitado temporalmente</Text>
                </View>
              </Pressable>
            </View>

            {currentUser?.id === originalUser.id && (
              <View style={styles.selfWarning}>
                <Ionicons name="information-circle" size={16} color={COLORS.warning} />
                <Text style={styles.selfWarningText}>
                  No puedes desactivar tu propia cuenta
                </Text>
              </View>
            )}

            {/* Info Note */}
            <View style={[styles.infoNote, isWebPlatform && WEB_NEUMORPHISM.pressed]}>
              <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
              <Text style={styles.infoNoteText}>
                Los cambios quedaran registrados en el historial de auditoria del sistema.
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Full Width Role Selection */}
        <Animated.View 
          style={[styles.webFullWidthCard, isWebPlatform && WEB_NEUMORPHISM.card]} 
          entering={FadeInDown.delay(300).duration(400)}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconContainer, NEUMORPHISM.raisedSoft]}>
              <Ionicons name="people-outline" size={20} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Rol del Usuario</Text>
              <Text style={styles.cardSubtitle}>Selecciona el rol que tendrá el usuario en el sistema</Text>
            </View>
          </View>
          {errors.role && (
            <Text style={styles.roleError}>{errors.role}</Text>
          )}
          <View style={styles.rolesGrid}>
            {ROLE_OPTIONS.map((role) => (
              <RoleCard
                key={role.value}
                role={role}
                selected={selectedRole === role.value}
                onSelect={() => {
                  if (!isDeleted) {
                    setSelectedRole(role.value);
                    if (errors.role) {
                      setErrors((prev) => ({ ...prev, role: '' }));
                    }
                  }
                }}
                disabled={isDeleted}
              />
            ))}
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
  cancelButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: COLORS.neumorphBg,
    ...webStyles,
  },
  cancelButtonPressed: {
    backgroundColor: COLORS.gray100,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    ...webStyles,
  },
  submitButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  deletedWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deletedWarningText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.danger,
    fontWeight: '500',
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
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  formHalf: {
    flex: 1,
  },
  inputSpacer: {
    height: SPACING.md,
  },
  previewSection: {
    marginTop: SPACING.xl,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.4)',
  },
  previewCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    marginBottom: SPACING.md,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewAvatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  previewAvatarInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  previewInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  previewName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  previewEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  previewBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  previewRoleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  previewRoleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  previewStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  previewStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  previewStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusToggleContainer: {
    gap: SPACING.md,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    gap: SPACING.md,
    ...webStyles,
  },
  statusOptionActive: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.successLight,
  },
  statusOptionInactive: {
    borderColor: COLORS.warning,
    backgroundColor: COLORS.warningLight,
  },
  statusOptionPressed: {
    opacity: 0.9,
  },
  statusIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  statusIconContainerActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  statusIconContainerInactive: {
    backgroundColor: COLORS.warning,
    borderColor: COLORS.warning,
  },
  statusInfo: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  statusLabelActive: {
    color: COLORS.success,
  },
  statusLabelInactive: {
    color: COLORS.warning,
  },
  statusDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  selfWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    gap: SPACING.xs,
  },
  selfWarningText: {
    fontSize: 12,
    color: COLORS.warning,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  rolesGrid: {
    gap: SPACING.sm,
  },
  roleCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    ...webStyles,
  },
  roleCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  roleCardPressed: {
    opacity: 0.9,
  },
  roleCardDisabled: {
    opacity: 0.6,
  },
  roleCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  roleIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  roleLabelSelected: {
    color: COLORS.primary,
  },
  roleDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  roleCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
  },
  roleCheckboxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  roleError: {
    fontSize: 12,
    color: COLORS.danger,
    marginBottom: SPACING.md,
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
