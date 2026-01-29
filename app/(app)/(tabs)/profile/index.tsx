import { memo, useState } from 'react';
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
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { COLORS, SHADOWS, RADIUS, SPACING } from '@components/children/shared';
import type { UserRole } from '@/types';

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
            <Ionicons name="shield-checkmark" size={12} color={COLORS.male} />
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

  // Hover states for web
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  // Web Menu Item with hover
  const WebMenuItem = memo(function WebMenuItem({
    id,
    icon,
    iconColor,
    title,
    subtitle,
    onPress,
  }: MenuItemProps & { id: string }) {
    const isHovered = hoveredItem === id;
    return (
      <Pressable
        style={[
          styles.webMenuItem,
          isHovered && styles.webMenuItemHovered,
        ]}
        onPress={onPress}
        onHoverIn={() => setHoveredItem(id)}
        onHoverOut={() => setHoveredItem(null)}
      >
        <View style={[styles.webMenuIcon, { backgroundColor: iconColor }]}>
          <Ionicons name={icon} size={22} color={COLORS.white} />
        </View>
        <View style={styles.webMenuTextContainer}>
          <Text style={styles.webMenuTitle}>{title}</Text>
          <Text style={styles.webMenuSubtitle}>{subtitle}</Text>
        </View>
        <View style={[styles.webMenuArrow, isHovered && styles.webMenuArrowHovered]}>
          <Ionicons name="chevron-forward" size={20} color={isHovered ? COLORS.white : COLORS.primary} />
        </View>
      </Pressable>
    );
  });

  // Web Layout - Full-width dashboard
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Configuracion</Text>
              <Text style={styles.webSubtitle}>Administra tu cuenta y preferencias</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.webLogoutBtn, pressed && styles.webLogoutBtnPressed]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
              <Text style={styles.webLogoutBtnText}>Cerrar Sesion</Text>
            </Pressable>
          </Animated.View>

          {/* Profile Card - Large */}
          <Animated.View style={styles.webProfileCard} entering={FadeInDown.delay(100).duration(400)}>
            <View style={styles.webProfileAvatar}>
              <Text style={styles.webProfileAvatarText}>{getInitials()}</Text>
            </View>
            <View style={styles.webProfileInfo}>
              <Text style={styles.webProfileName}>
                {user?.first_name} {user?.last_name}
              </Text>
              <Text style={styles.webProfileEmail}>{user?.email}</Text>
              {user?.role && (
                <View style={styles.webRoleBadge}>
                  <Ionicons name="shield-checkmark" size={14} color={COLORS.male} />
                  <Text style={styles.webRoleBadgeText}>{ROLE_LABELS[user.role]}</Text>
                </View>
              )}
            </View>
            <Pressable
              style={({ pressed }) => [styles.webEditProfileBtn, pressed && styles.webEditProfileBtnPressed]}
              onPress={openEditName}
            >
              <Ionicons name="create-outline" size={18} color={COLORS.primary} />
              <Text style={styles.webEditProfileBtnText}>Editar Perfil</Text>
            </Pressable>
          </Animated.View>

          {/* Two Column Grid */}
          <View style={styles.webTwoColumnGrid}>
            {/* Left Column - Account Settings */}
            <Animated.View style={styles.webColumn} entering={FadeInDown.delay(200).duration(400)}>
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.primaryLight }]}>
                  <Ionicons name="person-circle-outline" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.webSectionTitle}>Cuenta</Text>
              </View>
              <View style={styles.webMenuGrid}>
                <WebMenuItem
                  id="edit-name"
                  icon="person-outline"
                  iconColor={COLORS.success}
                  title="Editar Nombre"
                  subtitle="Cambiar tu nombre y apellido"
                  onPress={openEditName}
                />
                <WebMenuItem
                  id="change-password"
                  icon="lock-closed-outline"
                  iconColor={COLORS.warning}
                  title="Cambiar Contrasena"
                  subtitle="Actualiza tu contrasena de acceso"
                  onPress={openChangePassword}
                />
              </View>
            </Animated.View>

            {/* Right Column - Resources */}
            <Animated.View style={styles.webColumn} entering={FadeInDown.delay(300).duration(400)}>
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.maleLight }]}>
                  <Ionicons name="library-outline" size={20} color={COLORS.male} />
                </View>
                <Text style={styles.webSectionTitle}>Recursos</Text>
              </View>
              <View style={styles.webMenuGrid}>
                <WebMenuItem
                  id="education"
                  icon="book-outline"
                  iconColor={COLORS.male}
                  title="Informacion sobre Anemia"
                  subtitle="Aprende sobre prevencion y sintomas"
                  onPress={handleEducation}
                />
              </View>
            </Animated.View>
          </View>

          {/* Admin Section - Full Width */}
          {isAdmin && (
            <Animated.View style={styles.webAdminSection} entering={FadeInDown.delay(400).duration(400)}>
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: '#EDE9FE' }]}>
                  <Ionicons name="settings-outline" size={20} color="#8B5CF6" />
                </View>
                <Text style={styles.webSectionTitle}>Administracion</Text>
                <View style={styles.webAdminBadge}>
                  <Text style={styles.webAdminBadgeText}>Solo Admin</Text>
                </View>
              </View>
              <View style={styles.webAdminGrid}>
                <WebMenuItem
                  id="ai-models"
                  icon="cube-outline"
                  iconColor="#8B5CF6"
                  title="Gestion de Modelos IA"
                  subtitle="Configurar y administrar modelos de ML"
                  onPress={openAIModels}
                />
              </View>
            </Animated.View>
          )}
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
              iconColor={COLORS.male}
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
    backgroundColor: COLORS.gray100,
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
    backgroundColor: COLORS.maleLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.male,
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

  // Menu Item - Clean horizontal layout with shadow
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  menuItemPressed: {
    backgroundColor: COLORS.gray100,
    transform: [{ scale: 0.99 }],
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

  // Web Layout - Full-width dashboard
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.gray50,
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
  webLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  webLogoutBtnPressed: {
    backgroundColor: '#FECACA',
  },
  webLogoutBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  webProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    ...SHADOWS.lg,
  },
  webProfileAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webProfileAvatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
  },
  webProfileInfo: {
    flex: 1,
    marginLeft: SPACING.lg,
  },
  webProfileName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webProfileEmail: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  webRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.maleLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    gap: 6,
  },
  webRoleBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.male,
  },
  webEditProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  webEditProfileBtnPressed: {
    backgroundColor: COLORS.primaryLighter,
  },
  webEditProfileBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webTwoColumnGrid: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  webColumn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.md,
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
  webMenuGrid: {
    gap: SPACING.md,
  },
  webMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  webMenuItemHovered: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
    transform: [{ scale: 1.01 }],
  },
  webMenuIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webMenuTextContainer: {
    flex: 1,
  },
  webMenuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  webMenuSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  webMenuArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webMenuArrowHovered: {
    backgroundColor: COLORS.primary,
  },
  webAdminSection: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },
  webAdminBadge: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  webAdminBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  webAdminGrid: {
    gap: SPACING.md,
  },
});
