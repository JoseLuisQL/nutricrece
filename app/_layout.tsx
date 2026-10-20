import { installWebIconFonts } from '@services/iconFonts';
import { Slot } from 'expo-router';
import { TamaguiProvider } from 'tamagui';
import config from '../tamagui.config';
import { installMockBackendInterceptor } from '@services/mockBackend';

installWebIconFonts();
installMockBackendInterceptor();

export default function RootLayout() {
  return (
    <TamaguiProvider config={config} defaultTheme="light">
      <Slot />
    </TamaguiProvider>
  );
}

