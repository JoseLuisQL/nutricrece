import { Redirect, Stack } from 'expo-router';
import { Platform } from 'react-native';
import { useAuthStore } from '@stores/authStore';

export default function AuthLayout() {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'web' ? 'fade' : 'slide_from_right',
        animationDuration: 300,
        contentStyle: { backgroundColor: '#E8F5F0' },
      }}
    >
      <Stack.Screen 
        name="login" 
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen 
        name="register" 
        options={{
          animation: Platform.OS === 'web' ? 'fade' : 'slide_from_right',
        }}
      />
    </Stack>
  );
}
