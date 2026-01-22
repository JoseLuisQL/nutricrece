import { memo } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';

const COLORS = {
  primary: '#2B8B7B',
  background: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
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
  { name: 'children', title: 'Mis Niños', icon: 'people-outline', iconActive: 'people', href: '/(app)/(tabs)/children' },
  { name: 'evaluations', title: 'Evaluaciones', icon: 'eye-outline', iconActive: 'eye', href: '/(app)/(tabs)/evaluations' },
  { name: 'history', title: 'Resultados', icon: 'document-text-outline', iconActive: 'document-text', href: '/(app)/(tabs)/history' },
  { name: 'profile', title: 'Configuración', icon: 'settings-outline', iconActive: 'settings', href: '/(app)/(tabs)/profile' },
  { name: 'admin', title: 'Usuarios', icon: 'shield-outline', iconActive: 'shield', href: '/(app)/(tabs)/admin', adminOnly: true },
];

interface WebSidebarProps {
  collapsed?: boolean;
}

export const WebSidebar = memo(function WebSidebar({ collapsed = false }: WebSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const isActive = (item: NavItem) => {
    if (item.name === 'home') {
      return pathname === '/home' || pathname === '/(app)/(tabs)/home';
    }
    return pathname.includes(`/${item.name}`);
  };

  // Filter nav items based on user role
  const visibleNavItems = navItems.filter(item => !item.adminOnly || isAdmin);

  return (
    <View style={[styles.sidebar, collapsed && styles.sidebarCollapsed]}>
      {collapsed ? (
        <View style={styles.logoCollapsed}>
          <Ionicons name="leaf" size={28} color={COLORS.primary} />
        </View>
      ) : (
        <Image
          source={require('../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      )}
      <View style={styles.navItems}>
        {visibleNavItems.map((item) => {
          const active = isActive(item);
          return (
            <Pressable
              key={item.name}
              style={[
                styles.navItem,
                collapsed && styles.navItemCollapsed,
                active && styles.navItemActive
              ]}
              onPress={() => router.push(item.href as any)}
            >
              <Ionicons
                name={active ? item.iconActive : item.icon}
                size={collapsed ? 22 : 20}
                color={active ? COLORS.primary : COLORS.textSecondary}
              />
              {!collapsed && (
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                  {item.title}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sidebar: {
    width: 240,
    backgroundColor: COLORS.white,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  sidebarCollapsed: {
    width: 72,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  logo: {
    width: 140,
    height: 50,
    marginBottom: 32,
    alignSelf: 'center',
  },
  logoCollapsed: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  navItems: {
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 12,
  },
  navItemCollapsed: {
    paddingHorizontal: 0,
    justifyContent: 'center',
    width: 48,
    height: 48,
  },
  navItemActive: {
    backgroundColor: COLORS.background,
  },
  navLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
