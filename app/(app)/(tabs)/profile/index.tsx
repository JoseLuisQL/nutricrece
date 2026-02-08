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
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import type { UserRole } from '@/types';

const ROLE_LABELS: Record<UserRole, string> = {
  parent: 'Padre/Madre',
  health_tech: 'Tecnico de Salud',
  nutritionist: 'Nutricionista',
  researcher: 'Investigador',
  admin: 'Administrador',
};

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
      <View style={styles.menuArrow}>
        <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
      </View>
    </Pressable>
  );
});

const SectionTitle = memo(function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.sectionTitleContainer}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
});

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

const webStyles = {
  container: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  profileCard: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  section: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  menuItem: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  menuItemHovered: {
    boxShadow: WEB_NEUMORPHISM.pressed,
    transform: 'scale(0.99)',
  },
  statCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  logoutBtn: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  logoutBtnPressed: {
    boxShadow: WEB_NEUMORPHISM.pressed,
  },
};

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

  const openReports = () => {
    router.push('/(app)/(tabs)/profile/reports');
  };

  const isAdmin = user?.role === 'admin';

  const getInitials = () => {
    const firstInitial = user?.first_name?.charAt(0) || '';
    const lastInitial = user?.last_name?.charAt(0) || '';
    return `${firstInitial}${lastInitial}`.toUpperCase();
  };

  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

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
          isWeb && (isHovered ? webStyles.menuItemHovered : webStyles.menuItem) as never,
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

  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Configuracion</Text>
              <Text style={styles.webSubtitle}>Administra tu cuenta y preferencias</Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.webLogoutBtn,
                pressed && styles.webLogoutBtnPressed,
                isWeb && webStyles.logoutBtn as never,
              ]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
              <Text style={styles.webLogoutBtnText}>Cerrar Sesion</Text>
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[styles.webProfileCard, isWeb && webStyles.profileCard as never]}
            entering={FadeInDown.delay(100).duration(400)}
          >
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

          <View style={styles.webTwoColumnGrid}>
            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.section as never]}
              entering={FadeInDown.delay(200).duration(400)}
            >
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

            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.section as never]}
              entering={FadeInDown.delay(300).duration(400)}
            >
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

          {isAdmin && (
            <Animated.View
              style={[styles.webAdminSection, isWeb && webStyles.section as never]}
              entering={FadeInDown.delay(400).duration(400)}
            >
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
                <WebMenuItem
                  id="reports"
                  icon="bar-chart-outline"
                  iconColor="#10B981"
                  title="Centro de Reportes"
                  subtitle="Estadisticas y metricas del sistema"
                  onPress={openReports}
                />
              </View>
            </Animated.View>
          )}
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
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          <Text style={styles.cardTitle}>Configuracion</Text>
          <Text style={styles.cardSubtitle}>Administra tu cuenta y preferencias</Text>

          <ProfileCard
            initials={getInitials()}
            firstName={user?.first_name}
            lastName={user?.last_name}
            email={user?.email}
            role={user?.role}
          />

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
                <MenuItem
                  icon="bar-chart-outline"
                  iconColor="#10B981"
                  title="Centro de Reportes"
                  subtitle="Estadisticas y metricas del sistema"
                  onPress={openReports}
                />
              </View>
            </>
          )}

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
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    gap: 12,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  profileAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...NEUMORPHISM.raisedSoft,
  },
  profileAvatarText: {
    fontSize: 20,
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
  menuList: {
    gap: 12,
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  menuItemPressed: {
    ...NEUMORPHISM.pressed,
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
  menuArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutContainer: {
    marginTop: 24,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    ...NEUMORPHISM.raised,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  logoutButtonPressed: {
    ...NEUMORPHISM.pressed,
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.danger,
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
  webLogoutBtn: {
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
  webLogoutBtnPressed: {
    backgroundColor: COLORS.dangerLight,
  },
  webLogoutBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  webProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
  webMenuGrid: {
    gap: SPACING.md,
  },
  webMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webMenuItemHovered: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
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
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
