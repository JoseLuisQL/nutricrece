import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { TamaguiProvider, YStack, Spinner, Text } from 'tamagui';
import config from '../tamagui.config';
import { useAuthStore } from '@stores/authStore';

export default function RootLayout() {
  const { isLoading, initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <TamaguiProvider config={config} defaultTheme="light">
      {isLoading ? (
        <YStack flex={1} justifyContent="center" alignItems="center" backgroundColor="$background">
          <Spinner size="large" color="$primary" />
          <Text marginTop="$2" color="$textSecondary">
            Cargando...
          </Text>
        </YStack>
      ) : (
        <Slot />
      )}
    </TamaguiProvider>
  );
}
