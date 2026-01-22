import { useState, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { Input } from '@components/ui/Input';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
};

// Header Component - Curved green header with logo (matching other modules)
const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Cambiar Contrasena</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

// Lock Icon Component
const LockIcon = memo(function LockIcon() {
  return (
    <Animated.View
      style={styles.iconContainer}
      entering={FadeIn.delay(100).duration(400)}
    >
      <View style={[styles.iconCircle, { borderColor: COLORS.warning }]}>
        <Ionicons name="lock-closed" size={40} color={COLORS.warning} />
      </View>
    </Animated.View>
  );
});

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
        <Text style={styles.webTitle}>Cambiar Contrasena</Text>
        <Text style={styles.webSubtitle}>Actualiza tu contrasena de acceso</Text>
      </View>
    </View>
  );
});

// Password Requirements Component
const PasswordRequirements = memo(function PasswordRequirements({ password }: { password: string }) {
  const requirements = [
    { label: 'Minimo 8 caracteres', met: password.length >= 8 },
    { label: 'Al menos una letra', met: /[a-zA-Z]/.test(password) },
    { label: 'Al menos un numero', met: /[0-9]/.test(password) },
  ];

  return (
    <Animated.View
      entering={FadeIn.delay(350).duration(400)}
      style={styles.requirementsContainer}
    >
      <Text style={styles.requirementsTitle}>Requisitos de contrasena:</Text>
      {requirements.map((req, index) => (
        <View key={index} style={styles.requirementRow}>
          <Ionicons
            name={req.met ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={req.met ? COLORS.success : COLORS.textMuted}
          />
          <Text
            style={[
              styles.requirementText,
              req.met && styles.requirementTextMet,
            ]}
          >
            {req.label}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
});

export default function ChangePasswordScreen() {
  const { token } = useAuthStore();
  const media = useMedia();

  // Form states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    if (!currentPassword) {
      newErrors.currentPassword = 'La contrasena actual es requerida';
    }
    if (!newPassword) {
      newErrors.newPassword = 'La nueva contrasena es requerida';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'La contrasena debe tener al menos 8 caracteres';
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirma la nueva contrasena';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Las contrasenas no coinciden';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/me/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        if (data.detail === 'Current password is incorrect') {
          setErrors({ currentPassword: 'La contrasena actual es incorrecta' });
        } else {
          Alert.alert('Error', data.detail || 'Error al cambiar la contrasena');
        }
        return;
      }

      Alert.alert('Exito', 'Contrasena cambiada correctamente', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  // Web Layout - Centered card approach
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {/* Header */}
            <WebHeader />

            {/* Lock Icon */}
            <LockIcon />

            {/* Description */}
            <Animated.View
              entering={FadeIn.delay(150).duration(400)}
              style={styles.descriptionContainer}
            >
              <Text style={styles.description}>
                Por seguridad, introduce tu contrasena actual antes de crear una nueva. Asegurate de elegir una contrasena segura.
              </Text>
            </Animated.View>

            {/* Form */}
            <Animated.View
              entering={FadeInDown.delay(200).duration(400).springify()}
              style={styles.formContainer}
            >
              <Input
                label="Contrasena Actual"
                placeholder="Tu contrasena actual"
                type="password"
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  if (errors.currentPassword) {
                    setErrors((prev) => ({ ...prev, currentPassword: '' }));
                  }
                }}
                errorMessage={errors.currentPassword}
                fullWidth
              />
              <View style={styles.inputSpacer} />
              <Input
                label="Nueva Contrasena"
                placeholder="Minimo 8 caracteres"
                type="password"
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  if (errors.newPassword) {
                    setErrors((prev) => ({ ...prev, newPassword: '' }));
                  }
                }}
                errorMessage={errors.newPassword}
                fullWidth
              />
              <View style={styles.inputSpacer} />
              <Input
                label="Confirmar Nueva Contrasena"
                placeholder="Repite la nueva contrasena"
                type="password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                errorMessage={errors.confirmPassword}
                fullWidth
              />
            </Animated.View>

            {/* Password Requirements */}
            <PasswordRequirements password={newPassword} />

            {/* Info Note */}
            <Animated.View
              entering={FadeIn.delay(400).duration(400)}
              style={styles.infoContainer}
            >
              <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
              <Text style={styles.infoText}>
                Tu nueva contrasena sera requerida para iniciar sesion en todos tus dispositivos.
              </Text>
            </Animated.View>

            {/* Buttons */}
            <Animated.View
              entering={FadeInDown.delay(500).duration(400).springify()}
              style={styles.buttonContainer}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.primaryButtonPressed,
                  loading && styles.buttonDisabled,
                ]}
                onPress={handleSave}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="key" size={20} color={COLORS.white} />
                    <Text style={styles.primaryButtonText}>Cambiar Contrasena</Text>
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
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card
  return (
    <View style={styles.container}>
      {/* Curved Header */}
      <Header />

      {/* Floating Card */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Lock Icon */}
          <LockIcon />

          {/* Description */}
          <Animated.View
            entering={FadeIn.delay(150).duration(400)}
            style={styles.descriptionContainer}
          >
            <Text style={styles.description}>
              Por seguridad, introduce tu contrasena actual antes de crear una nueva.
            </Text>
          </Animated.View>

          {/* Form */}
          <Animated.View
            entering={FadeInDown.delay(200).duration(400).springify()}
            style={styles.formContainer}
          >
            <Input
              label="Contrasena Actual"
              placeholder="Tu contrasena actual"
              type="password"
              value={currentPassword}
              onChangeText={(text) => {
                setCurrentPassword(text);
                if (errors.currentPassword) {
                  setErrors((prev) => ({ ...prev, currentPassword: '' }));
                }
              }}
              errorMessage={errors.currentPassword}
              fullWidth
            />
            <View style={styles.inputSpacer} />
            <Input
              label="Nueva Contrasena"
              placeholder="Minimo 8 caracteres"
              type="password"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (errors.newPassword) {
                  setErrors((prev) => ({ ...prev, newPassword: '' }));
                }
              }}
              errorMessage={errors.newPassword}
              fullWidth
            />
            <View style={styles.inputSpacer} />
            <Input
              label="Confirmar Nueva Contrasena"
              placeholder="Repite la nueva contrasena"
              type="password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              errorMessage={errors.confirmPassword}
              fullWidth
            />
          </Animated.View>

          {/* Password Requirements */}
          <PasswordRequirements password={newPassword} />

          {/* Info Note */}
          <Animated.View
            entering={FadeIn.delay(400).duration(400)}
            style={styles.infoContainer}
          >
            <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Tu nueva contrasena sera requerida en todos tus dispositivos.
            </Text>
          </Animated.View>

          {/* Buttons */}
          <Animated.View
            entering={FadeInDown.delay(500).duration(400).springify()}
            style={styles.buttonContainer}
          >
            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="key" size={20} color={COLORS.white} />
                  <Text style={styles.primaryButtonText}>Cambiar Contrasena</Text>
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
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },

  // Header - Curved green header with logo (matching other modules)
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
  headerPlaceholder: {
    width: 40,
  },
  logo: {
    width: 140,
    height: 50,
  },

  // ScrollView for floating card
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Floating Card (matching other modules)
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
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
    backgroundColor: COLORS.warningLight,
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

  // Form
  formContainer: {
    marginBottom: 16,
  },
  inputSpacer: {
    height: 16,
  },

  // Password Requirements
  requirementsContainer: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  requirementsTitle: {
    fontSize: 13,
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
    fontSize: 13,
    color: COLORS.textMuted,
  },
  requirementTextMet: {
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

  // Web Layout - Centered card approach (matching other modules)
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
    maxWidth: 520,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 32,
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
});
