import { useState, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Modal,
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
import { Input } from '@components/ui/Input';
import type { UserRole } from '@/types';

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
  blue: '#3B82F6',
  blueLight: '#DBEAFE',
};

// Role display labels in Spanish
const ROLE_LABELS: Record<UserRole, string> = {
  parent: 'Padre/Madre',
  health_tech: 'Tecnico de Salud',
  nutritionist: 'Nutricionista',
  researcher: 'Investigador',
  admin: 'Administrador',
};

// Header Component - Curved green header with logo (matching other modules)
const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

// Menu Item Component - Consistent with other modules
interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgColor: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  index: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const MenuItem = memo(function MenuItem({
  icon,
  iconColor,
  iconBgColor,
  title,
  subtitle,
  onPress,
  index,
}: MenuItemProps) {
  return (
    <AnimatedPressable
      style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
      onPress={onPress}
      entering={FadeInDown.delay(index * 100).duration(400).springify()}
      layout={Layout.springify()}
    >
      <View style={[styles.menuIconContainer, { backgroundColor: iconBgColor }]}>
        <View style={[styles.menuIconInner, { backgroundColor: iconColor }]}>
          <Ionicons name={icon} size={18} color={COLORS.white} />
        </View>
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.menuArrowContainer}>
        <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
      </View>
    </AnimatedPressable>
  );
});

// Section Title Component
const SectionTitle = memo(function SectionTitle({ title, delay }: { title: string; delay: number }) {
  return (
    <Animated.View
      entering={FadeIn.delay(delay).duration(400)}
      style={styles.sectionTitleContainer}
    >
      <Text style={styles.sectionTitle}>{title}</Text>
    </Animated.View>
  );
});

export default function ProfileScreen() {
  const { user, token, logout, setUser } = useAuthStore();
  const media = useMedia();

  // Modal states
  const [editNameVisible, setEditNameVisible] = useState(false);
  const [changePasswordVisible, setChangePasswordVisible] = useState(false);

  // Form states
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleEducation = () => {
    router.push('/(app)/(tabs)/profile/education');
  };

  const openEditName = () => {
    setFirstName(user?.first_name || '');
    setLastName(user?.last_name || '');
    setErrors({});
    setEditNameVisible(true);
  };

  const openChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    setChangePasswordVisible(true);
  };

  const handleSaveName = async () => {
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
      const response = await fetch(`${API_BASE_URL}/api/v1/users/me`, {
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
      setEditNameVisible(false);
      Alert.alert('Exito', 'Perfil actualizado correctamente');
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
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

      setChangePasswordVisible(false);
      Alert.alert('Exito', 'Contrasena cambiada correctamente');
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // Get user initials for avatar
  const getInitials = () => {
    const firstInitial = user?.first_name?.charAt(0) || '';
    const lastInitial = user?.last_name?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  // User Profile Card Component
  const ProfileCard = memo(function ProfileCard({ index }: { index: number }) {
    return (
      <Animated.View
        style={styles.profileCard}
        entering={FadeInDown.delay(index * 100).duration(400).springify()}
        layout={Layout.springify()}
      >
        <View style={styles.profileAvatarContainer}>
          <View style={styles.profileAvatarInner}>
            <Text style={styles.profileAvatarText}>{getInitials()}</Text>
          </View>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>
            {user?.first_name} {user?.last_name}
          </Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.blue} />
            <Text style={styles.roleBadgeText}>
              {user?.role ? ROLE_LABELS[user.role] : ''}
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  });

  // Modal Edit Name
  const renderEditNameModal = () => (
    <Modal
      visible={editNameVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setEditNameVisible(false)}
    >
      <View style={styles.modalContainer}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <Pressable
            style={({ pressed }) => [styles.modalCloseButton, pressed && styles.modalCloseButtonPressed]}
            onPress={() => setEditNameVisible(false)}
          >
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </Pressable>
          <Text style={styles.modalTitle}>Editar Nombre</Text>
          <View style={styles.modalPlaceholder} />
        </View>

        {/* Modal Content */}
        <ScrollView style={styles.modalContent} contentContainerStyle={styles.modalScrollContent}>
          <View style={styles.modalIconContainer}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="person" size={32} color={COLORS.primary} />
            </View>
          </View>

          <Text style={styles.modalDescription}>
            Actualiza tu nombre y apellido para personalizar tu perfil.
          </Text>

          <View style={styles.modalForm}>
            <Input
              label="Nombre"
              placeholder="Tu nombre"
              value={firstName}
              onChangeText={setFirstName}
              errorMessage={errors.firstName}
              fullWidth
            />
            <Input
              label="Apellido"
              placeholder="Tu apellido"
              value={lastName}
              onChangeText={setLastName}
              errorMessage={errors.lastName}
              fullWidth
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleSaveName}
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
        </ScrollView>
      </View>
    </Modal>
  );

  // Modal Change Password
  const renderChangePasswordModal = () => (
    <Modal
      visible={changePasswordVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setChangePasswordVisible(false)}
    >
      <View style={styles.modalContainer}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <Pressable
            style={({ pressed }) => [styles.modalCloseButton, pressed && styles.modalCloseButtonPressed]}
            onPress={() => setChangePasswordVisible(false)}
          >
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </Pressable>
          <Text style={styles.modalTitle}>Cambiar Contrasena</Text>
          <View style={styles.modalPlaceholder} />
        </View>

        {/* Modal Content */}
        <ScrollView style={styles.modalContent} contentContainerStyle={styles.modalScrollContent}>
          <View style={styles.modalIconContainer}>
            <View style={[styles.modalIconCircle, { borderColor: COLORS.warning }]}>
              <Ionicons name="lock-closed" size={32} color={COLORS.warning} />
            </View>
          </View>

          <Text style={styles.modalDescription}>
            Por seguridad, introduce tu contrasena actual antes de crear una nueva.
          </Text>

          <View style={styles.modalForm}>
            <Input
              label="Contrasena Actual"
              placeholder="Tu contrasena actual"
              type="password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              errorMessage={errors.currentPassword}
              fullWidth
            />
            <Input
              label="Nueva Contrasena"
              placeholder="Minimo 8 caracteres"
              type="password"
              value={newPassword}
              onChangeText={setNewPassword}
              errorMessage={errors.newPassword}
              fullWidth
            />
            <Input
              label="Confirmar Nueva Contrasena"
              placeholder="Repite la nueva contrasena"
              type="password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              errorMessage={errors.confirmPassword}
              fullWidth
            />
          </View>

          {/* Password strength info */}
          <View style={styles.infoContainer}>
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Tu contrasena debe tener al menos 8 caracteres. Te recomendamos usar una combinacion de letras, numeros y simbolos.
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleChangePassword}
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
        </ScrollView>
      </View>
    </Modal>
  );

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
            <View style={styles.webHeader}>
              <Text style={styles.webTitle}>Configuracion</Text>
              <Text style={styles.webSubtitle}>Administra tu cuenta y preferencias</Text>
            </View>

            {/* Profile Card */}
            <ProfileCard index={0} />

            {/* Account Section */}
            <SectionTitle title="CUENTA" delay={100} />
            <MenuItem
              icon="person-outline"
              iconColor={COLORS.success}
              iconBgColor={COLORS.successLight}
              title="Editar Nombre"
              subtitle="Cambiar tu nombre y apellido"
              onPress={openEditName}
              index={1}
            />
            <MenuItem
              icon="lock-closed-outline"
              iconColor={COLORS.warning}
              iconBgColor={COLORS.warningLight}
              title="Cambiar Contrasena"
              subtitle="Actualiza tu contrasena de acceso"
              onPress={openChangePassword}
              index={2}
            />

            {/* Resources Section */}
            <SectionTitle title="RECURSOS" delay={300} />
            <MenuItem
              icon="book-outline"
              iconColor={COLORS.blue}
              iconBgColor={COLORS.blueLight}
              title="Informacion sobre Anemia"
              subtitle="Aprende sobre prevencion y sintomas"
              onPress={handleEducation}
              index={3}
            />

            {/* Logout Button */}
            <Animated.View
              entering={FadeIn.delay(500).duration(400)}
              style={styles.logoutContainer}
            >
              <Pressable
                style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
                <Text style={styles.logoutButtonText}>Cerrar Sesion</Text>
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>

        {/* Modals */}
        {renderEditNameModal()}
        {renderChangePasswordModal()}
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
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Card Header */}
          <Text style={styles.cardTitle}>Configuracion</Text>
          <Text style={styles.cardSubtitle}>Administra tu cuenta y preferencias</Text>

          {/* Profile Card */}
          <ProfileCard index={0} />

          {/* Account Section */}
          <SectionTitle title="CUENTA" delay={200} />
          <View style={styles.menuList}>
            <MenuItem
              icon="person-outline"
              iconColor={COLORS.success}
              iconBgColor={COLORS.successLight}
              title="Editar Nombre"
              subtitle="Cambiar tu nombre y apellido"
              onPress={openEditName}
              index={1}
            />
            <MenuItem
              icon="lock-closed-outline"
              iconColor={COLORS.warning}
              iconBgColor={COLORS.warningLight}
              title="Cambiar Contrasena"
              subtitle="Actualiza tu contrasena de acceso"
              onPress={openChangePassword}
              index={2}
            />
          </View>

          {/* Resources Section */}
          <SectionTitle title="RECURSOS" delay={400} />
          <View style={styles.menuList}>
            <MenuItem
              icon="book-outline"
              iconColor={COLORS.blue}
              iconBgColor={COLORS.blueLight}
              title="Informacion sobre Anemia"
              subtitle="Aprende sobre prevencion y sintomas"
              onPress={handleEducation}
              index={3}
            />
          </View>

          {/* Logout Button */}
          <Animated.View
            entering={FadeIn.delay(600).duration(400)}
            style={styles.logoutContainer}
          >
            <Pressable
              style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
              <Text style={styles.logoutButtonText}>Cerrar Sesion</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </ScrollView>

      {/* Modals */}
      {renderEditNameModal()}
      {renderChangePasswordModal()}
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
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 180,
    height: 70,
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
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 20,
  },

  // Profile Card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  profileAvatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.blue,
  },

  // Section Title
  sectionTitleContainer: {
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },

  // Menu List
  menuList: {
    gap: 12,
    marginBottom: 8,
  },

  // Menu Item
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 14,
  },
  menuItemPressed: {
    backgroundColor: COLORS.border,
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  menuArrowContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Logout Button
  logoutContainer: {
    marginTop: 24,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
  },
  logoutButtonPressed: {
    backgroundColor: '#FECACA',
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.danger,
  },

  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 16 : 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalPlaceholder: {
    width: 40,
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 24,
  },
  modalIconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  modalForm: {
    gap: 16,
    marginBottom: 24,
  },

  // Primary Button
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
  buttonDisabled: {
    opacity: 0.7,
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
    maxWidth: 600,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeader: {
    marginBottom: 32,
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
