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
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';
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
        <Text style={styles.headerTitle}>Editar Nombre</Text>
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

const ProfileIcon = memo(function ProfileIcon() {
  return (
    <Animated.View
      style={styles.iconContainer}
      entering={FadeIn.delay(100).duration(400)}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="person" size={40} color={COLORS.primary} />
      </View>
    </Animated.View>
  );
});

const webStyles = {
  card: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  previewCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  formSection: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  infoCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  button: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  buttonPressed: {
    boxShadow: WEB_NEUMORPHISM.pressed,
  },
};

export default function EditNameScreen() {
  const { user, token, setUser } = useAuthStore();
  const media = useMedia();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    if (!firstName.trim()) {
      newErrors.firstName = 'El nombre es requerido';
    }
    if (!lastName.trim()) {
      newErrors.lastName = 'El apellido es requerido';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        Alert.alert('Error', data.detail || 'Error al actualizar el perfil');
        return;
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      Alert.alert('Exito', 'Perfil actualizado correctamente', [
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

  const getInitials = () => {
    const firstInitial = firstName?.charAt(0) || '';
    const lastInitial = lastName?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  const PreviewCard = memo(function PreviewCard() {
    return (
      <Animated.View
        style={styles.previewCard}
        entering={FadeInDown.delay(200).duration(400).springify()}
        layout={Layout.springify()}
      >
        <Text style={styles.previewLabel}>Vista previa</Text>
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
            <Text style={styles.previewEmail}>{user?.email}</Text>
          </View>
        </View>
      </Animated.View>
    );
  });

  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Editar Nombre</Text>
              <Text style={styles.webSubtitle}>Actualiza tu nombre y apellido de perfil</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.webCancelBtn, pressed && styles.webCancelBtnPressed]}
              onPress={handleCancel}
            >
              <Ionicons name="close-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webCancelBtnText}>Cancelar</Text>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[styles.webPreviewCard, isWeb && webStyles.previewCard as never]}
            entering={FadeInDown.delay(100).duration(400)}
          >
            <View style={styles.webPreviewAvatar}>
              <Text style={styles.webPreviewAvatarText}>{getInitials() || '??'}</Text>
            </View>
            <View style={styles.webPreviewInfo}>
              <Text style={styles.webPreviewName}>
                {firstName.trim() || 'Nombre'} {lastName.trim() || 'Apellido'}
              </Text>
              <Text style={styles.webPreviewEmail}>{user?.email}</Text>
            </View>
          </Animated.View>

          <View style={styles.webTwoColumnGrid}>
            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.formSection as never]}
              entering={FadeInDown.delay(200).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.primaryLight }]}>
                  <Ionicons name="person-outline" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.webSectionTitle}>Informacion Personal</Text>
              </View>
              <View style={styles.webFormGrid}>
                <View style={styles.webFormField}>
                  <Input
                    label="Nombre"
                    placeholder="Tu nombre"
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
                <View style={styles.webFormField}>
                  <Input
                    label="Apellido"
                    placeholder="Tu apellido"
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
            </Animated.View>

            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.formSection as never]}
              entering={FadeInDown.delay(300).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.maleLight }]}>
                  <Ionicons name="information-circle-outline" size={20} color={COLORS.male} />
                </View>
                <Text style={styles.webSectionTitle}>Informacion</Text>
              </View>
              <View style={[styles.webInfoCard, isWeb && webStyles.infoCard as never]}>
                <Text style={styles.webInfoTitle}>Acerca de tu nombre</Text>
                <Text style={styles.webInfoText}>
                  Tu nombre será visible para otros usuarios en evaluaciones compartidas y en el historial de evaluaciones.
                </Text>
              </View>
              <View style={[styles.webInfoCardWarning, isWeb && webStyles.infoCard as never]}>
                <View style={styles.webInfoRow}>
                  <Ionicons name="shield-checkmark" size={20} color={COLORS.warning} />
                  <Text style={styles.webInfoTitleWarning}>Privacidad</Text>
                </View>
                <Text style={styles.webInfoTextWarning}>
                  Solo los usuarios autorizados podran ver tu informacion de perfil.
                </Text>
              </View>
            </Animated.View>
          </View>

          <Animated.View
            style={[styles.webActionBar, isWeb && webStyles.card as never]}
            entering={FadeInDown.delay(400).duration(400)}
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
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
                  <Text style={styles.webPrimaryButtonText}>Guardar Cambios</Text>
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
          <ProfileIcon />

          <Animated.View
            entering={FadeIn.delay(150).duration(400)}
            style={styles.descriptionContainer}
          >
            <Text style={styles.description}>
              Personaliza tu perfil actualizando tu nombre y apellido.
            </Text>
          </Animated.View>

          <PreviewCard />

          <Animated.View
            entering={FadeInDown.delay(300).duration(400).springify()}
            style={styles.formContainer}
          >
            <Input
              label="Nombre"
              placeholder="Tu nombre"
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
            <View style={styles.inputSpacer} />
            <Input
              label="Apellido"
              placeholder="Tu apellido"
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
          </Animated.View>

          <Animated.View
            entering={FadeIn.delay(400).duration(400)}
            style={styles.infoContainer}
          >
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Tu nombre será visible en evaluaciones compartidas y en el historial.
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
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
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
    borderColor: COLORS.primary,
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
  previewCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarText: {
    fontSize: 14,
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
  },
  formContainer: {
    marginBottom: 20,
  },
  inputSpacer: {
    height: 16,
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
  webPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webPreviewAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webPreviewAvatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
  },
  webPreviewInfo: {
    flex: 1,
    marginLeft: SPACING.lg,
  },
  webPreviewName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webPreviewEmail: {
    fontSize: 15,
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
  webFormField: {
    marginBottom: SPACING.sm,
  },
  webInfoCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webInfoCardWarning: {
    backgroundColor: COLORS.warningLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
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
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webInfoTitleWarning: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
  },
  webInfoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  webInfoTextWarning: {
    fontSize: 13,
    color: '#78350F',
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
