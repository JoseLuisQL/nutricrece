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
import type { TechnicalUserRole } from '@services/userService';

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

const ROLE_OPTIONS: { value: TechnicalUserRole; label: string; description: string; color: string; bgColor: string }[] = [
  {
    value: 'health_tech',
    label: 'Tecnico de Salud',
    description: 'Realiza evaluaciones y gestiona pacientes',
    color: COLORS.info,
    bgColor: COLORS.infoLight,
  },
  {
    value: 'nutritionist',
    label: 'Nutricionista',
    description: 'Revisa evaluaciones y crea planes nutricionales',
    color: COLORS.success,
    bgColor: COLORS.successLight,
  },
  {
    value: 'researcher',
    label: 'Investigador',
    description: 'Acceso a datos anonimizados para estudios',
    color: COLORS.warning,
    bgColor: COLORS.warningLight,
  },
];

// Web Header Component
const WebHeader = memo(function WebHeader() {
  return (
    <View style={styles.webHeaderRow}>
      <Pressable
        style={({ pressed }) => [styles.webBackButton, pressed && styles.webBackButtonPressed]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
      </Pressable>
      <View style={styles.webHeaderText}>
        <Text style={styles.webTitle}>Crear Nuevo Usuario</Text>
        <Text style={styles.webSubtitle}>Registra un nuevo usuario tecnico en el sistema</Text>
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
        <Ionicons name="person-add" size={40} color={COLORS.primary} />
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
              name={
                role.value === 'health_tech' ? 'medical' :
                role.value === 'nutritionist' ? 'nutrition' : 'flask'
              }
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

    // Email validation
    if (!email.trim()) {
      newErrors.email = 'El correo electronico es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Ingresa un correo electronico valido';
    }

    // Password validation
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

    // Confirm password validation
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirma la contraseña';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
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

  const handleCancel = () => {
    router.back();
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
            {role && (
              <View style={[styles.previewRoleBadge, { backgroundColor: role.bgColor }]}>
                <Text style={[styles.previewRoleText, { color: role.color }]}>{role.label}</Text>
              </View>
            )}
          </View>
        </View>
      </Animated.View>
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
        <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
          {/* Header */}
          <WebHeader />

          {/* User Icon */}
          <UserIcon />

          {/* Description */}
          <Animated.View
            entering={FadeIn.delay(100).duration(400)}
            style={styles.descriptionContainer}
          >
            <Text style={styles.description}>
              Crea una cuenta para un nuevo usuario tecnico. El usuario recibira sus credenciales para acceder al sistema.
            </Text>
          </Animated.View>

          {/* Preview */}
          <PreviewCard />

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

          {/* Form - Security */}
          <Animated.View
            entering={FadeInDown.delay(300).duration(400).springify()}
            style={styles.formSection}
          >
            <Text style={styles.sectionTitle}>Seguridad</Text>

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
          </Animated.View>

          {/* Info Note */}
          <Animated.View
            entering={FadeIn.delay(350).duration(400)}
            style={styles.infoContainer}
          >
            <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              El usuario podra cambiar su contraseña despues de iniciar sesion por primera vez. Se recomienda usar una contraseña temporal segura.
            </Text>
          </Animated.View>

          {/* Buttons */}
          <Animated.View
            entering={FadeInDown.delay(400).duration(400).springify()}
            style={styles.buttonContainer}
          >
            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="person-add" size={20} color={COLORS.white} />
                  <Text style={styles.primaryButtonText}>Crear Usuario</Text>
                </>
              )}
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.secondaryButtonPressed,
              ]}
              onPress={handleCancel}
              disabled={loading}
            >
              <Text style={styles.secondaryButtonText}>Cancelar</Text>
            </Pressable>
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
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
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

  // Password Requirements
  requirementsContainer: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  requirementsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  requirementTextValid: {
    color: COLORS.success,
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
    opacity: 0.7,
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
