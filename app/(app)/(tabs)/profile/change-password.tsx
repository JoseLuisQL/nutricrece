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
import { appFetch } from '@services/mockBackend';
import { Input } from '@components/ui/Input';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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

const webStyles = {
  card: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  formSection: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  requirementsCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  infoCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  button: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
};

export default function ChangePasswordScreen() {
  const { token } = useAuthStore();
  const media = useMedia();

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
      const response = await appFetch(`${API_BASE_URL}/api/v1/users/me/password`, {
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

  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Cambiar Contrasena</Text>
              <Text style={styles.webSubtitle}>Actualiza tu contrasena de acceso de forma segura</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.webCancelBtn, pressed && styles.webCancelBtnPressed]}
              onPress={handleCancel}
            >
              <Ionicons name="close-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webCancelBtnText}>Cancelar</Text>
            </Pressable>
          </Animated.View>

          <View style={styles.webTwoColumnGrid}>
            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.formSection as never]}
              entering={FadeInDown.delay(100).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.warningLight }]}>
                  <Ionicons name="lock-closed-outline" size={20} color={COLORS.warning} />
                </View>
                <Text style={styles.webSectionTitle}>Formulario de Contrasena</Text>
              </View>
              <View style={styles.webFormGrid}>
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
                <View style={styles.webInputSpacer} />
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
                <View style={styles.webInputSpacer} />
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
              </View>
            </Animated.View>

            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.formSection as never]}
              entering={FadeInDown.delay(200).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.successLight }]}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.success} />
                </View>
                <Text style={styles.webSectionTitle}>Requisitos de Seguridad</Text>
              </View>
              
              <View style={[styles.webRequirementsCard, isWeb && webStyles.requirementsCard as never]}>
                {[
                  { label: 'Minimo 8 caracteres', met: newPassword.length >= 8 },
                  { label: 'Al menos una letra', met: /[a-zA-Z]/.test(newPassword) },
                  { label: 'Al menos un numero', met: /[0-9]/.test(newPassword) },
                ].map((req, index) => (
                  <View key={index} style={styles.webRequirementRow}>
                    <Ionicons
                      name={req.met ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={req.met ? COLORS.success : COLORS.textMuted}
                    />
                    <Text style={[styles.webRequirementText, req.met && styles.webRequirementTextMet]}>
                      {req.label}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={[styles.webInfoCard, isWeb && webStyles.infoCard as never]}>
                <View style={styles.webInfoRow}>
                  <Ionicons name="information-circle" size={20} color={COLORS.primary} />
                  <Text style={styles.webInfoTitle}>Importante</Text>
                </View>
                <Text style={styles.webInfoText}>
                  Tu nueva contrasena sera requerida para iniciar sesion en todos tus dispositivos vinculados.
                </Text>
              </View>
            </Animated.View>
          </View>

          <Animated.View
            style={[styles.webActionBar, isWeb && webStyles.card as never]}
            entering={FadeInDown.delay(300).duration(400)}
          >
            <Pressable
              style={({ pressed }) => [
                styles.webPrimaryButton,
                pressed && styles.webPrimaryButtonPressed,
                loading && styles.buttonDisabled,
                isWeb && webStyles.button as never,
              ]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="key" size={20} color={COLORS.white} />
                  <Text style={styles.webPrimaryButtonText}>Cambiar Contrasena</Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          <LockIcon />

          <Animated.View
            entering={FadeIn.delay(150).duration(400)}
            style={styles.descriptionContainer}
          >
            <Text style={styles.description}>
              Por seguridad, introduce tu contrasena actual antes de crear una nueva.
            </Text>
          </Animated.View>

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

          <PasswordRequirements password={newPassword} />

          <Animated.View
            entering={FadeIn.delay(400).duration(400)}
            style={styles.infoContainer}
          >
            <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Tu nueva contrasena sera requerida en todos tus dispositivos.
            </Text>
          </Animated.View>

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
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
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
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    ...NEUMORPHISM.raised,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    ...NEUMORPHISM.raisedSoft,
  },
  descriptionContainer: {
    marginBottom: 20,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  formContainer: {
    marginBottom: 16,
  },
  inputSpacer: {
    height: 16,
  },
  requirementsContainer: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    ...NEUMORPHISM.pressed,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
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
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 24,
    ...NEUMORPHISM.pressed,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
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
    ...NEUMORPHISM.raised,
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
    backgroundColor: COLORS.neumorphBg,
    paddingVertical: 14,
    borderRadius: 28,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  secondaryButtonPressed: {
    ...NEUMORPHISM.pressed,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    padding: SPACING.xl,
    paddingBottom: 48,
  },
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  webCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCancelBtnPressed: {
    backgroundColor: COLORS.border,
  },
  webCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  webTwoColumnGrid: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  webColumn: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  webSectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  webFormGrid: {
    gap: SPACING.md,
  },
  webInputSpacer: {
    height: SPACING.md,
  },
  webRequirementsCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webRequirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  webRequirementText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  webRequirementTextMet: {
    color: COLORS.success,
    fontWeight: '500',
  },
  webInfoCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  webInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webInfoText: {
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 20,
  },
  webActionBar: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: RADIUS.button,
    gap: 8,
  },
  webPrimaryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webPrimaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});
