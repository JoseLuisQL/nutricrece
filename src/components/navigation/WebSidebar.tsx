import { memo, useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Image, Platform } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { getChildTerminology } from '@utils/childTerminology';
import { COLORS, NEUMORPHISM, WEB_NEUMORPHISM, RADIUS, SPACING } from '@components/children/shared';

interface NavItem {
  name: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
  href: string;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { name: 'home', title: 'Inicio', icon: 'home-outline', iconActive: 'home', href: '/(app)/(tabs)/home' },
  { name: 'children', title: 'Mis Ninos', icon: 'people-outline', iconActive: 'people', href: '/(app)/(tabs)/children' },
  { name: 'evaluations', title: 'Evaluaciones', icon: 'eye-outline', iconActive: 'eye', href: '/(app)/(tabs)/evaluations' },
  { name: 'history', title: 'Resultados', icon: 'document-text-outline', iconActive: 'document-text', href: '/(app)/(tabs)/history' },
  { name: 'profile', title: 'Configuracion', icon: 'settings-outline', iconActive: 'settings', href: '/(app)/(tabs)/profile' },
  { name: 'admin', title: 'Usuarios', icon: 'shield-outline', iconActive: 'shield', href: '/(app)/(tabs)/admin', adminOnly: true },
  { name: 'education-admin', title: 'Contenido Educativo', icon: 'library-outline', iconActive: 'library', href: '/(app)/(tabs)/profile/education-admin', adminOnly: true },
];

interface NavItemButtonProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onPress: () => void;
}

const NavItemButton = memo(function NavItemButton({ item, active, collapsed, onPress }: NavItemButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const isWeb = Platform.OS === 'web';
  
  const handleHoverIn = useCallback(() => setIsHovered(true), []);
  const handleHoverOut = useCallback(() => setIsHovered(false), []);

  const getNavItemWebStyle = () => {
    if (!isWeb) return {};
    if (active) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.raisedSoft;
    return {};
  };

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={handleHoverIn}
      onHoverOut={handleHoverOut}
      style={({ pressed }) => [
        styles.navItem,
        collapsed && styles.navItemCollapsed,
        active && styles.navItemActive,
        isHovered && !active && styles.navItemHover,
        pressed && styles.navItemPressed,
        getNavItemWebStyle(),
      ]}
    >
      {/* Active indicator bar */}
      {active && !collapsed && (
        <Animated.View style={styles.activeIndicator} />
      )}
      
      <View style={[
        styles.navIconContainer,
        active && styles.navIconContainerActive,
        collapsed && styles.navIconContainerCollapsed,
        NEUMORPHISM.raisedSoft,
        isWeb && (active ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
      ]}>
        <Ionicons
          name={active ? item.iconActive : item.icon}
          size={collapsed ? 22 : 20}
          color={active ? COLORS.primary : isHovered ? COLORS.primary : COLORS.textSecondary}
        />
      </View>
      
      {!collapsed && (
        <Text style={[
          styles.navLabel, 
          active && styles.navLabelActive,
          isHovered && !active && styles.navLabelHover,
        ]}>
          {item.title}
        </Text>
      )}
      
      {/* Hover arrow indicator */}
      {!collapsed && isHovered && !active && (
        <Ionicons 
          name="chevron-forward" 
          size={14} 
          color={COLORS.textMuted} 
          style={styles.navArrow}
        />
      )}
    </Pressable>
  );
});

interface WebSidebarProps {
  collapsed?: boolean;
}

export const WebSidebar = memo(function WebSidebar({ collapsed = false }: WebSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const isWeb = Platform.OS === 'web';
  const terminology = getChildTerminology(user?.role);

  const isActive = useCallback((item: NavItem) => {
    if (item.name === 'home') {
      return pathname === '/home' || pathname === '/(app)/(tabs)/home';
    }
    return pathname.includes(`/${item.name}`);
  }, [pathname]);

  const handleNavPress = useCallback((href: string) => {
    router.push(href as never);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    router.replace('/(auth)/login');
  }, [logout]);

  const localizedNavItems = navItems.map((item) => (
    item.name === 'children'
      ? { ...item, title: terminology.listTitle }
      : item
  ));
  const mainNavItems = localizedNavItems.filter(item => !item.adminOnly);
  const adminNavItems = localizedNavItems.filter(item => item.adminOnly && isAdmin);

  return (
    <View style={[
      styles.sidebar, 
      collapsed && styles.sidebarCollapsed,
      isWeb && webSidebarStyles,
    ]}>
      {/* Logo Section */}
      <View style={styles.logoSection}>
        {collapsed ? (
          <View style={[
            styles.logoCollapsed,
            NEUMORPHISM.raisedSoft,
            isWeb && WEB_NEUMORPHISM.raisedSoft,
          ]}>
            <Ionicons name="leaf" size={26} color={COLORS.primary} />
          </View>
        ) : (
          <View style={[styles.logoContainer, isWeb && WEB_NEUMORPHISM.raisedSoft]}>
            <Image
              source={require('../../../assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        )}
      </View>

      {/* Navigation Items */}
      <View style={styles.navContainer}>
        <View style={styles.navItems}>
          {mainNavItems.map((item) => (
            <NavItemButton
              key={item.name}
              item={item}
              active={isActive(item)}
              collapsed={collapsed}
              onPress={() => handleNavPress(item.href)}
            />
          ))}
        </View>

        {/* Admin Items */}
        {adminNavItems.length > 0 && (
          <View style={styles.navItems}>
            {!collapsed && <View style={styles.dividerSmall} />}
            {adminNavItems.map((item) => (
              <NavItemButton
                key={item.name}
                item={item}
                active={isActive(item)}
                collapsed={collapsed}
                onPress={() => handleNavPress(item.href)}
              />
            ))}
          </View>
        )}
      </View>

      {/* Bottom Section - Session and Version */}
      <View style={styles.bottomSection}>
        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            collapsed && styles.logoutButtonCollapsed,
            pressed && styles.logoutButtonPressed,
            isWeb && WEB_NEUMORPHISM.raisedSoft,
          ]}
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
          {!collapsed && <Text style={styles.logoutButtonText}>Cerrar sesión</Text>}
        </Pressable>
        {!collapsed && (
          <View style={[
            styles.versionContainer,
            isWeb && WEB_NEUMORPHISM.pressed,
          ]}>
            <Text style={styles.versionText}>NutriCrece v1.0</Text>
          </View>
        )}
      </View>
    </View>
  );
});

const webSidebarStyles = Platform.OS === 'web' ? {
  boxShadow: '8px 0 16px rgba(0,0,0,0.06), -4px 0 8px rgba(255,255,255,0.9)',
} : {};

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: COLORS.neumorphBg,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.6)',
    paddingVertical: 20,
    paddingHorizontal: 16,
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarCollapsed: {
    width: 72,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  
  // Logo Section
  logoSection: {
    paddingBottom: 16,
    alignItems: 'center',
  },
  logoContainer: {
    padding: SPACING.sm,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  logo: {
    width: 140,
    height: 50,
  },
  logoCollapsed: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.4)',
    marginVertical: 16,
    marginHorizontal: -4,
  },
  dividerSmall: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.4)',
    marginVertical: 12,
    marginHorizontal: 12,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0 1px 0 rgba(0,0,0,0.05)',
    } : {}),
  },

  // Navigation Container
  navContainer: {
    flex: 1,
    paddingTop: 8,
  },
  navItems: {
    gap: 4,
  },
  
  // Nav Item
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    gap: 12,
    position: 'relative',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'transparent',
    ...(Platform.OS === 'web' ? {
      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  navItemCollapsed: {
    paddingHorizontal: 0,
    justifyContent: 'center',
    width: 48,
    height: 48,
  },
  navItemActive: {
    backgroundColor: COLORS.neumorphBg,
    borderColor: 'rgba(43, 139, 123, 0.3)',
  },
  navItemHover: {
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transform: 'translateX(2px)',
    } : {}),
  },
  navItemPressed: {
    opacity: 0.9,
  },

  // Active Indicator
  activeIndicator: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    ...(Platform.OS === 'web' ? {
      boxShadow: '2px 0 4px rgba(43, 139, 123, 0.3)',
    } : {}),
  },

  // Nav Icon
  navIconContainer: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  navIconContainerActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: 'rgba(43, 139, 123, 0.2)',
  },
  navIconContainerCollapsed: {
    width: 40,
    height: 40,
  },

  // Nav Label
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    ...(Platform.OS === 'web' ? {
      transition: 'color 0.2s ease-out',
    } : {}),
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  navLabelHover: {
    color: COLORS.textPrimary,
  },
  
  // Nav Arrow
  navArrow: {
    opacity: 0.5,
  },

  // Bottom Section
  bottomSection: {
    marginTop: 'auto',
    paddingTop: 16,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logoutButton: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.18)',
    ...(Platform.OS === 'web' ? {
      cursor: 'pointer',
      transition: 'all 0.2s ease-out',
    } : {}),
  },
  logoutButtonCollapsed: {
    width: 48,
    paddingHorizontal: 0,
  },
  logoutButtonPressed: {
    opacity: 0.85,
  },
  logoutButtonText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  versionContainer: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  versionText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
});
