import { Redirect, Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useAuthStore } from '@stores/authStore';
import { useSync, useTokenRefresh } from '@hooks/index';
import { SyncIndicator } from '@components/ui';

export default function AppLayout() {
  const { isAuthenticated } = useAuthStore();
  const { isSyncing, pendingCount, isOnline, triggerSync } = useSync();

  // Enable proactive token refresh while authenticated
  useTokenRefresh();

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }} />
      <View style={styles.syncIndicatorContainer}>
        <SyncIndicator
          isSyncing={isSyncing}
          pendingCount={pendingCount}
          isOnline={isOnline}
          onPress={triggerSync}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  syncIndicatorContainer: {
    position: 'absolute',
    top: 50,
    right: 16,
    zIndex: 1000,
  },
});
