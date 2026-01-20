import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@stores/authStore';

export default function AppLayout() {
  const { isAuthenticated } = useAuthStore();

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
