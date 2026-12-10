import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Platform, View, StyleSheet, useWindowDimensions } from 'react-native';
import { WebSidebar } from '@components/navigation/WebSidebar';
import { useAuthStore } from '@stores/authStore';
import { getChildTerminology } from '@utils/childTerminology';

const BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
};

export default function TabsLayout() {
  const isWeb = Platform.OS === 'web';
  const { width } = useWindowDimensions();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const terminology = getChildTerminology(user?.role);

  const isSmallScreen = width < BREAKPOINTS.mobile;
  const isMediumScreen = width >= BREAKPOINTS.mobile && width < BREAKPOINTS.tablet;

  // Web: pantallas pequeñas muestran tab bar, medianas/grandes muestran sidebar
  if (isWeb && !isSmallScreen) {
    return (
      <View style={styles.webContainer}>
        <WebSidebar collapsed={isMediumScreen} />
        <View style={styles.webContent}>
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarStyle: { display: 'none' },
            }}
          >
            <Tabs.Screen name="home" />
            <Tabs.Screen name="children" />
            <Tabs.Screen name="history" />
            <Tabs.Screen name="evaluations" />
            <Tabs.Screen name="profile" />
            <Tabs.Screen name="admin" options={{ href: isAdmin ? undefined : null }} />
          </Tabs>
        </View>
      </View>
    );
  }

  // Móvil nativo o web en pantalla pequeña: mostrar tab bar
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2B8B7B',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'ios' ? 24 : 12,
          paddingTop: 8,
          height: Platform.OS === 'ios' ? 88 : 70,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="children"
        options={{
          title: terminology.listTitle,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Resultados',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chart-line" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="evaluations"
        options={{
          title: 'Evaluaciones',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="eye-check" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Configuración',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          href: null, // Hide admin tab on mobile
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  webContent: {
    flex: 1,
  },
});
