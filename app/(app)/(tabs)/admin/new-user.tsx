import { useState, memo } from 'react';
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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { Input } from '@components/ui/Input';
import { createUser } from '@services/userService';
import { COLORS, SHADOWS, RADIUS, SPACING } from '@components/children/shared';
import type { TechnicalUserRole } from '@services/userService';

const ROLE_OPTIONS: { value: TechnicalUserRole; label: string; description: string; color: string; bgColor: string; icon: keyof typeof Ionicons.glyphMap }[] = [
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

// Role Card Component
interface RoleCardProps {
  role: typeof ROLE_OPTIONS[0];
  selected: boolean;
  onSelect: () => void;
  index: number;
}

const RoleCard = memo(function RoleCard({ role, selected, onSelect, index }: RoleCardProps) {
  return (
    <Animated.View entering={FadeInDown.delay(200 + index * 50).duration(300)}>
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
            <Ionicons name={role.icon} size={24} color={role.color} />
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

// Password Requirements Component
interface PasswordRequirementsProps {
  password: string;
}

const PasswordRequirements = memo(function PasswordRequirements({ password }: PasswordRequirementsProps) {
  const requirements = [
    { label: 'Al menos 8 caracteres', valid: password.length >= 8 },
    { label: 'Una letra mayuscula', valid: /[A-Z]/.test(password) },
    { label: 'Una letra minuscula', valid: /[a-z]/.test(password) },
    { label: 'Un numero', valid: /[0-9]/.test(password) },
  ];

  return (
    <View style={styles.requirementsContainer}>
      <Text style={styles.requirementsTitle}>Requisitos de contraseña:</Text>
      {requirements.map((req, index) => (
        <View key={index} style={styles.requirementRow}>
          <Ionicons
            name={req.valid ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={req.valid ? COLORS.success : COLORS.textMuted}
          />
          <Text style={[styles.requirementText, req.valid && styles.requirementTextValid]}>
            {req.label}
          </Text>
        </View>
      ))}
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

export default function NewUserScreen() {
  const { token, user } = useAuthStore();

  const isAdmin = user?.role === 'admin';
  const isWebPlatform = Platform.OS === 'web';

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedRole, setSelectedRole] = useState<TechnicalUserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!email.trim()) {
      newErrors.email = 'El correo electronico es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Ingresa un correo electronico valido';
    }

    if (!password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (password.length < 8) {
      newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
    } else if (!/[A-Z]/.test(password)) {
      newErrors.password = 'La contraseña debe tener al menos una mayuscula';
    } else if (!/[a-z]/.test(password)) {
      newErrors.password = 'La contraseña debe tener al menos una minuscula';
    } else if (!/[0-9]/.test(password)) {
      newErrors.password = 'La contraseña debe tener al menos un numero';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirma la contraseña';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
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

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await createUser(token!, {
        email: email.trim(),
        password,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        role: selectedRole!,
      });

      if (result.success) {
        Alert.alert(
          'Usuario Creado',
          `El usuario ${firstName} ${lastName} ha sido creado exitosamente.`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        if (result.error?.includes('already registered')) {
          setErrors({ email: 'Este correo ya esta registrado' });
        } else {
          Alert.alert('Error', result.error || 'Error al crear el usuario');
        }
      }
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // Get user initials for preview
  const getInitials = () => {
    const firstInitial = firstName?.charAt(0) || '';
    const lastInitial = lastName?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  // Preview Card Component
  const PreviewCard = memo(function PreviewCard() {
    const role = ROLE_OPTIONS.find(r => r.value === selectedRole);

    return (
      <View style={styles.previewCard}>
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
            {role && (
              <View style={[styles.previewRoleBadge, { backgroundColor: role.bgColor }]}>
                <Text style={[styles.previewRoleText, { color: role.color }]}>{role.label}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  });

  // Show access denied for non-admin or non-web
  if (!isWebPlatform || !isAdmin) {
    return <AccessDenied />;
  }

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
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
            </Pressable>
            <View style={styles.headerIconContainer}>
              <Ionicons name="person-add" size={24} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.pageTitle}>Crear Nuevo Usuario</Text>
              <Text style={styles.pageSubtitle}>Registra un nuevo usuario tecnico en el sistema</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [styles.cancelButton, pressed && styles.cancelButtonPressed]}
              onPress={() => router.back()}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                pressed && styles.submitButtonPressed,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color={COLORS.white} />
                  <Text style={styles.submitButtonText}>Crear Usuario</Text>
                </>
              )}
            </Pressable>
          </View>
        </Animated.View>

        {/* Two Column Grid */}
        <View style={styles.webTwoColumnGrid}>
          {/* Left Column - Informacion Personal */}
          <Animated.View 
            style={styles.webCard} 
            entering={FadeInDown.delay(100).duration(400)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardIconContainer}>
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
            />

            {/* Preview Card inside the left column */}
            <View style={styles.previewSection}>
              <PreviewCard />
            </View>
          </Animated.View>

          {/* Right Column - Seguridad */}
          <Animated.View 
            style={styles.webCard} 
            entering={FadeInDown.delay(200).duration(400)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardIconContainer}>
                <Ionicons name="shield-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>Seguridad</Text>
            </View>

            <Input
              label="Contraseña"
              placeholder="Minimo 8 caracteres"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              errorMessage={errors.password}
              type="password"
              fullWidth
            />

            <PasswordRequirements password={password} />

            <View style={styles.inputSpacer} />

            <Input
              label="Confirmar Contraseña"
              placeholder="Repite la contraseña"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              errorMessage={errors.confirmPassword}
              type="password"
              fullWidth
            />

            {/* Info Note */}
            <View style={styles.infoContainer}>
              <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
              <Text style={styles.infoText}>
                El usuario podra cambiar su contraseña despues de iniciar sesion por primera vez.
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Full Width Role Selection */}
        <Animated.View 
          style={styles.webFullWidthCard} 
          entering={FadeInDown.delay(300).duration(400)}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardIconContainer}>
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
            {ROLE_OPTIONS.map((role, index) => (
              <RoleCard
                key={role.value}
                role={role}
                selected={selectedRole === role.value}
                onSelect={() => {
                  setSelectedRole(role.value);
                  if (errors.role) {
                    setErrors((prev) => ({ ...prev, role: '' }));
                  }
                }}
                index={index}
              />
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.gray50,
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
    borderBottomColor: COLORS.border,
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
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  backButtonPressed: {
    backgroundColor: COLORS.gray100,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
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
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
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
    ...SHADOWS.sm,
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
    opacity: 0.7,
  },
  webTwoColumnGrid: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  webCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    ...SHADOWS.md,
  },
  webFullWidthCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    ...SHADOWS.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cardIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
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
    borderTopColor: COLORS.border,
  },
  previewCard: {
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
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
  previewRoleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  previewRoleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  requirementsContainer: {
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  requirementsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  requirementTextValid: {
    color: COLORS.success,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
  rolesGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  roleCard: {
    flex: 1,
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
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
    alignItems: 'center',
    gap: SPACING.md,
  },
  roleIconContainer: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    alignItems: 'center',
  },
  roleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  roleLabelSelected: {
    color: COLORS.primary,
  },
  roleDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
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
    marginBottom: SPACING.md,
  },
  accessDeniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxxl,
    backgroundColor: COLORS.primaryLight,
  },
  accessDeniedCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 48,
    alignItems: 'center',
    maxWidth: 400,
    ...SHADOWS.lg,
  },
  accessDeniedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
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
  },
  accessDeniedButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
