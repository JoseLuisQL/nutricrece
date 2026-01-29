import { memo, useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, Image, Platform } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';

const COLORS = {
  primary: '#2B8B7B',
  primaryLight: '#E8F5F0',
  primaryHover: 'rgba(43, 139, 123, 0.08)',
  background: '#FAFBFC',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
};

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
];

interface NavItemButtonProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onPress: () => void;
}

const NavItemButton = memo(function NavItemButton({ item, active, collapsed, onPress }: NavItemButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  const handleHoverIn = useCallback(() => setIsHovered(true), []);
  const handleHoverOut = useCallback(() => setIsHovered(false), []);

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
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const isActive = useCallback((item: NavItem) => {
    if (item.name === 'home') {
      return pathname === '/home' || pathname === '/(app)/(tabs)/home';
    }
    return pathname.includes(`/${item.name}`);
  }, [pathname]);

  const handleNavPress = useCallback((href: string) => {
    router.push(href as never);
  }, []);

  const mainNavItems = navItems.filter(item => !item.adminOnly);
  const adminNavItems = navItems.filter(item => item.adminOnly && isAdmin);

  return (
    <View style={[styles.sidebar, collapsed && styles.sidebarCollapsed]}>
      {/* Logo Section */}
      <View style={styles.logoSection}>
        {collapsed ? (
          <View style={styles.logoCollapsed}>
            <Ionicons name="leaf" size={26} color={COLORS.primary} />
          </View>
        ) : (
          <Image
            source={require('../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        )}
      </View>

      {/* Navigation Items - Simple list without section titles */}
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

        {/* Admin Items - Same style, just separated */}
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

      {/* Bottom Section - Version */}
      <View style={styles.bottomSection}>
        {!collapsed && (
          <Text style={styles.versionText}>NutriCrece v1.0</Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: COLORS.white,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    paddingVertical: 20,
    paddingHorizontal: 16,
    display: 'flex',
    flexDirection: 'column',
    ...(Platform.OS === 'web' ? {
      boxShadow: '2px 0 8px rgba(0, 0, 0, 0.04)',
    } : {}),
  },
  sidebarCollapsed: {
    width: 72,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  
  // Logo Section
  logoSection: {
    paddingBottom: 16,
  },
  logo: {
    width: 150,
    height: 55,
    alignSelf: 'center',
  },
  logoCollapsed: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 16,
    marginHorizontal: -4,
  },
  dividerSmall: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 8,
    marginHorizontal: 12,
  },

  // Navigation Container
  navContainer: {
    flex: 1,
    paddingTop: 8,
  },
  navItems: {
    gap: 2,
  },
  
  // Nav Item
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 12,
    position: 'relative',
    ...(Platform.OS === 'web' ? {
      transition: 'all 0.2s ease-out',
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
    backgroundColor: COLORS.primaryLight,
  },
  navItemHover: {
    backgroundColor: COLORS.primaryHover,
  },
  navItemPressed: {
    backgroundColor: COLORS.primaryLight,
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
  },

  // Nav Icon
  navIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconContainerActive: {
    backgroundColor: 'rgba(43, 139, 123, 0.12)',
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
  },
  versionText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
});
