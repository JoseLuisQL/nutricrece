import { memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import type { UserRole } from '@/types';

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

// Menu Item Component - Clean horizontal layout
interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}

const MenuItem = memo(function MenuItem({
  icon,
  iconColor,
  title,
  subtitle,
  onPress,
}: MenuItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
      onPress={onPress}
    >
      <View style={[styles.menuIcon, { backgroundColor: iconColor }]}>
        <Ionicons name={icon} size={18} color={COLORS.white} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
    </Pressable>
  );
});

// Section Title Component
const SectionTitle = memo(function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.sectionTitleContainer}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
});

// User Profile Card Component
interface ProfileCardProps {
  initials: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: UserRole;
}

const ProfileCard = memo(function ProfileCard({
  initials,
  firstName,
  lastName,
  email,
  role,
}: ProfileCardProps) {
  return (
    <View style={styles.profileCard}>
      <View style={styles.profileAvatar}>
        <Text style={styles.profileAvatarText}>{initials}</Text>
      </View>
      <View style={styles.profileInfo}>
        <Text style={styles.profileName} numberOfLines={1}>
          {firstName} {lastName}
        </Text>
        <Text style={styles.profileEmail} numberOfLines={1}>{email}</Text>
        {role && (
          <View style={styles.roleBadge}>
            <Ionicons name="shield-checkmark" size={12} color={COLORS.blue} />
            <Text style={styles.roleBadgeText}>{ROLE_LABELS[role]}</Text>
          </View>
        )}
      </View>
    </View>
  );
});

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const media = useMedia();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleEducation = () => {
    router.push('/(app)/(tabs)/profile/education');
  };

  const openEditName = () => {
    router.push('/(app)/(tabs)/profile/edit-name');
  };

  const openChangePassword = () => {
    router.push('/(app)/(tabs)/profile/change-password');
  };

  const openAIModels = () => {
    router.push('/(app)/(tabs)/profile/ai-models/' as never);
  };

  // Check if user is admin for showing admin-only options
  const isAdmin = user?.role === 'admin';

  // Get user initials for avatar
  const getInitials = () => {
    const firstInitial = user?.first_name?.charAt(0) || '';
    const lastInitial = user?.last_name?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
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
            <View style={styles.webHeader}>
              <Text style={styles.webTitle}>Configuracion</Text>
              <Text style={styles.webSubtitle}>Administra tu cuenta y preferencias</Text>
            </View>

            {/* Profile Card */}
            <ProfileCard
              initials={getInitials()}
              firstName={user?.first_name}
              lastName={user?.last_name}
              email={user?.email}
              role={user?.role}
            />

            {/* Account Section */}
            <SectionTitle title="CUENTA" />
            <View style={styles.menuList}>
              <MenuItem
                icon="person-outline"
                iconColor={COLORS.success}
                title="Editar Nombre"
                subtitle="Cambiar tu nombre y apellido"
                onPress={openEditName}
              />
              <MenuItem
                icon="lock-closed-outline"
                iconColor={COLORS.warning}
                title="Cambiar Contrasena"
                subtitle="Actualiza tu contrasena de acceso"
                onPress={openChangePassword}
              />
            </View>

            {/* Admin Section - Only visible for admin users */}
            {isAdmin && (
              <>
                <SectionTitle title="ADMINISTRACION" />
                <View style={styles.menuList}>
                  <MenuItem
                    icon="cube-outline"
                    iconColor="#8B5CF6"
                    title="Gestion de Modelos IA"
                    subtitle="Configurar y administrar modelos de ML"
                    onPress={openAIModels}
                  />
                </View>
              </>
            )}

            {/* Resources Section */}
            <SectionTitle title="RECURSOS" />
            <View style={styles.menuList}>
              <MenuItem
                icon="book-outline"
                iconColor={COLORS.blue}
                title="Informacion sobre Anemia"
                subtitle="Aprende sobre prevencion y sintomas"
                onPress={handleEducation}
              />
            </View>

            {/* Logout Button */}
            <View style={styles.logoutContainer}>
              <Pressable
                style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
                <Text style={styles.logoutButtonText}>Cerrar Sesion</Text>
              </Pressable>
            </View>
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
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Card Header */}
          <Text style={styles.cardTitle}>Configuracion</Text>
          <Text style={styles.cardSubtitle}>Administra tu cuenta y preferencias</Text>

          {/* Profile Card */}
          <ProfileCard
            initials={getInitials()}
            firstName={user?.first_name}
            lastName={user?.last_name}
            email={user?.email}
            role={user?.role}
          />

          {/* Account Section */}
          <SectionTitle title="CUENTA" />
          <View style={styles.menuList}>
            <MenuItem
              icon="person-outline"
              iconColor={COLORS.success}
              title="Editar Nombre"
              subtitle="Cambiar tu nombre y apellido"
              onPress={openEditName}
            />
            <MenuItem
              icon="lock-closed-outline"
              iconColor={COLORS.warning}
              title="Cambiar Contrasena"
              subtitle="Actualiza tu contrasena de acceso"
              onPress={openChangePassword}
            />
          </View>

          {/* Admin Section - Only visible for admin users */}
          {isAdmin && (
            <>
              <SectionTitle title="ADMINISTRACION" />
              <View style={styles.menuList}>
                <MenuItem
                  icon="cube-outline"
                  iconColor="#8B5CF6"
                  title="Gestion de Modelos IA"
                  subtitle="Configurar y administrar modelos de ML"
                  onPress={openAIModels}
                />
              </View>
            </>
          )}

          {/* Resources Section */}
          <SectionTitle title="RECURSOS" />
          <View style={styles.menuList}>
            <MenuItem
              icon="book-outline"
              iconColor={COLORS.blue}
              title="Informacion sobre Anemia"
              subtitle="Aprende sobre prevencion y sintomas"
              onPress={handleEducation}
            />
          </View>

          {/* Logout Button */}
          <View style={styles.logoutContainer}>
            <Pressable
              style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
              <Text style={styles.logoutButtonText}>Cerrar Sesion</Text>
            </Pressable>
          </View>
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
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
    gap: 12,
  },
  profileAvatar: {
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

  // Menu Item - Clean horizontal layout
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  menuItemPressed: {
    backgroundColor: COLORS.border,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextContainer: {
    flex: 1,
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
