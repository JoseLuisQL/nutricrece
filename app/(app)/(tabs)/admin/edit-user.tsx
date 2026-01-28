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

const ROLE_OPTIONS: { value: UserRole; label: string; description: string; color: string; bgColor: string; icon: string }[] = [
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

// User Icon Component
const UserIcon = memo(function UserIcon() {
  return (
    <Animated.View
      style={styles.iconContainer}
      entering={FadeIn.delay(100).duration(400)}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="create" size={40} color={COLORS.primary} />
      </View>
    </Animated.View>
  );
});

// Role Card Component
interface RoleCardProps {
  role: typeof ROLE_OPTIONS[0];
  selected: boolean;
  onSelect: () => void;
  index: number;
}

const RoleCard = memo(function RoleCard({ role, selected, onSelect, index }: RoleCardProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(200 + index * 50).duration(300)}
    >
      <Pressable
        style={({ pressed }) => [
          styles.roleCard,
          selected && styles.roleCardSelected,
          pressed && styles.roleCardPressed,
        ]}
        onPress={onSelect}
      >
        <View style={styles.roleCardContent}>
          <View style={[styles.roleIconContainer, { backgroundColor: role.bgColor }]}>
            <Ionicons
              name={role.icon as keyof typeof Ionicons.glyphMap}
              size={24}
              color={role.color}
            />
          </View>
          <View style={styles.roleInfo}>
            <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>{role.label}</Text>
            <Text style={styles.roleDescription}>{role.description}</Text>
          </View>
          <View style={[styles.roleCheckbox, selected && styles.roleCheckboxSelected]}>
            {selected && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
          </View>
        </View>
      </Pressable>
    </Animated.View>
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

// Preview Card Component
interface PreviewCardProps {
  firstName: string;
  lastName: string;
  email: string;
  selectedRole: UserRole | null;
  isActive: boolean;
}

const PreviewCard = memo(function PreviewCard({ firstName, lastName, email, selectedRole, isActive }: PreviewCardProps) {
  const role = ROLE_OPTIONS.find(r => r.value === selectedRole);
  const getInitials = () => {
    const firstInitial = firstName?.charAt(0) || '';
    const lastInitial = lastName?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  return (
    <Animated.View
      style={styles.previewCard}
      entering={FadeInDown.delay(150).duration(400).springify()}
      layout={Layout.springify()}
    >
      <Text style={styles.previewLabel}>Vista previa del usuario</Text>
      <View style={styles.previewContent}>
        <View style={styles.previewAvatarContainer}>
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
    </Animated.View>
  );
});

export default function EditUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user: currentUser } = useAuthStore();

  const isAdmin = currentUser?.role === 'admin';
  const isWebPlatform = Platform.OS === 'web';

  // User data state
  const [originalUser, setOriginalUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form states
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
      // Populate form with user data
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

    // Email validation
    if (!email.trim()) {
      newErrors.email = 'El correo electronico es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Ingresa un correo electronico valido';
    }

    // First name validation
    if (!firstName.trim()) {
      newErrors.firstName = 'El nombre es requerido';
    }

    // Last name validation
    if (!lastName.trim()) {
      newErrors.lastName = 'El apellido es requerido';
    }

    // Role validation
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

    // Check if trying to deactivate self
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

      // Only include changed fields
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

  if (loadError || !originalUser) {
    return (
      <View style={styles.webContainer}>
        <View style={styles.webCard}>
          <WebHeader title="Editar Usuario" subtitle="Error al cargar" />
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
        <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
          {/* Header */}
          <WebHeader
            title="Editar Usuario"
            subtitle={`ID: ${originalUser.id.slice(0, 8)}...`}
          />

          {/* User Icon */}
          <UserIcon />

          {/* Description */}
          <Animated.View
            entering={FadeIn.delay(100).duration(400)}
            style={styles.descriptionContainer}
          >
            <Text style={styles.description}>
              Modifica la informacion del usuario. Los cambios se guardaran cuando presiones el boton &quot;Guardar Cambios&quot;.
            </Text>
          </Animated.View>

          {/* Deleted Warning */}
          {isDeleted && (
            <Animated.View
              entering={FadeInDown.delay(120).duration(400)}
              style={styles.deletedWarning}
            >
              <Ionicons name="warning" size={20} color={COLORS.danger} />
              <Text style={styles.deletedWarningText}>
                Este usuario ha sido eliminado. No es posible editarlo.
              </Text>
            </Animated.View>
          )}

          {/* Preview */}
          <PreviewCard
            firstName={firstName}
            lastName={lastName}
            email={email}
            selectedRole={selectedRole}
            isActive={isActive}
          />

          {/* Form - Personal Info */}
          <Animated.View
            entering={FadeInDown.delay(200).duration(400).springify()}
            style={styles.formSection}
          >
            <Text style={styles.sectionTitle}>Informacion Personal</Text>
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
          </Animated.View>

          {/* Form - Role Selection */}
          <Animated.View
            entering={FadeInDown.delay(250).duration(400).springify()}
            style={styles.formSection}
          >
            <Text style={styles.sectionTitle}>Rol del Usuario</Text>
            <Text style={styles.sectionDescription}>
              Selecciona el rol que tendrá el usuario en el sistema
            </Text>
            {errors.role && (
              <Text style={styles.roleError}>{errors.role}</Text>
            )}
            <View style={styles.rolesContainer}>
              {ROLE_OPTIONS.map((role, index) => (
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
                  index={index}
                />
              ))}
            </View>
          </Animated.View>

          {/* Form - Status */}
          <Animated.View
            entering={FadeInDown.delay(300).duration(400).springify()}
            style={styles.formSection}
          >
            <Text style={styles.sectionTitle}>Estado de la Cuenta</Text>
            <Text style={styles.sectionDescription}>
              Activa o desactiva el acceso del usuario al sistema
            </Text>
            <View style={styles.statusToggleContainer}>
              <Pressable
                style={({ pressed }) => [
                  styles.statusOption,
                  isActive && styles.statusOptionActive,
                  pressed && !isDeleted && styles.statusOptionPressed,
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
          </Animated.View>

          {/* Info Note */}
          <Animated.View
            entering={FadeIn.delay(350).duration(400)}
            style={styles.infoContainer}
          >
            <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Los cambios quedaran registrados en el historial de auditoria del sistema para fines de seguridad.
            </Text>
          </Animated.View>

          {/* Buttons */}
          {!isDeleted && (
            <Animated.View
              entering={FadeInDown.delay(400).duration(400).springify()}
              style={styles.buttonContainer}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.primaryButtonPressed,
                  (saving || !hasChanges()) && styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={saving || !hasChanges()}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="save" size={20} color={COLORS.white} />
                    <Text style={styles.primaryButtonText}>Guardar Cambios</Text>
                  </>
                )}
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.secondaryButtonPressed,
                ]}
                onPress={handleCancel}
                disabled={saving}
              >
                <Text style={styles.secondaryButtonText}>Cancelar</Text>
              </Pressable>
            </Animated.View>
          )}

          {isDeleted && (
            <Animated.View
              entering={FadeInDown.delay(400).duration(400).springify()}
              style={styles.buttonContainer}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.secondaryButtonPressed,
                ]}
                onPress={() => router.back()}
              >
                <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
                <Text style={styles.secondaryButtonText}>Volver</Text>
              </Pressable>
            </Animated.View>
          )}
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

  // Icon Container
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Description
  descriptionContainer: {
    marginBottom: 20,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Deleted Warning
  deletedWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  deletedWarningText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.danger,
    fontWeight: '500',
  },

  // Preview Card
  previewCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewAvatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginLeft: 12,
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
    marginBottom: 6,
  },
  previewBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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

  // Form Sections
  formSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    gap: 16,
  },
  formHalf: {
    flex: 1,
  },
  inputSpacer: {
    height: 16,
  },

  // Role Cards
  rolesContainer: {
    gap: 12,
  },
  roleCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  roleCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  roleCardPressed: {
    opacity: 0.9,
  },
  roleCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
    marginLeft: 12,
  },
  roleLabel: {
    fontSize: 15,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCheckboxSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  roleError: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: -8,
    marginBottom: 12,
  },

  // Status Toggle
  statusToggleContainer: {
    gap: 12,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 12,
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
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  statusIconContainerActive: {
    backgroundColor: COLORS.success,
  },
  statusIconContainerInactive: {
    backgroundColor: COLORS.warning,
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
    marginTop: 12,
    gap: 6,
  },
  selfWarningText: {
    fontSize: 12,
    color: COLORS.warning,
  },

  // Info Container
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Buttons
  buttonContainer: {
    gap: 12,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 28,
    gap: 8,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.grayLight,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.border,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  buttonDisabled: {
    opacity: 0.5,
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
