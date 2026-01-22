import { memo } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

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
}

const navItems: NavItem[] = [
  { name: 'home', title: 'Inicio', icon: 'home-outline', iconActive: 'home', href: '/(app)/(tabs)/home' },
  { name: 'children', title: 'Mis Niños', icon: 'people-outline', iconActive: 'people', href: '/(app)/(tabs)/children' },
  { name: 'history', title: 'Resultados', icon: 'document-text-outline', iconActive: 'document-text', href: '/(app)/(tabs)/history' },
  { name: 'evaluations', title: 'Educación', icon: 'book-outline', iconActive: 'book', href: '/(app)/(tabs)/evaluations' },
  { name: 'recipes', title: 'Recetas', icon: 'restaurant-outline', iconActive: 'restaurant', href: '/(app)/(tabs)/profile/education' },
  { name: 'profile', title: 'Configuración', icon: 'settings-outline', iconActive: 'settings', href: '/(app)/(tabs)/profile' },
];

export const WebSidebar = memo(function WebSidebar() {
  const pathname = usePathname();

  const isActive = (item: NavItem) => {
    if (item.name === 'home') {
      return pathname === '/home' || pathname === '/(app)/(tabs)/home';
    }
    return pathname.includes(`/${item.name}`);
  };

  return (
    <View style={styles.sidebar}>
      <Image
        source={require('../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <View style={styles.navItems}>
        {navItems.map((item) => {
          const active = isActive(item);
          return (
            <Pressable
              key={item.name}
              style={[styles.navItem, active && styles.navItemActive]}
              onPress={() => router.push(item.href as any)}
            >
              <Ionicons
                name={active ? item.iconActive : item.icon}
                size={20}
                color={active ? COLORS.primary : COLORS.textSecondary}
              />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                {item.title}
              </Text>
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
  logo: {
    width: 140,
    height: 50,
    marginBottom: 32,
    alignSelf: 'center',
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
