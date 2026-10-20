import { useState, useCallback, useRef, memo } from 'react';
import { 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  Pressable,
  TextInput as RNTextInput,
  StyleSheet,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
import { YStack, Text, XStack, Image, isWeb, useMedia } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { appFetch } from '@services/mockBackend';
import { AuthCard, AuthInput, AuthButton } from '@components/auth';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const validators = {
  email: (value: string): string | null => {
    if (!value.trim()) {
      return 'El correo electronico es requerido';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      return 'Por favor ingresa un correo electronico valido';
    }
    return null;
  },
  password: (value: string): string | null => {
    if (!value) {
      return 'La contrasena es requerida';
    }
    if (value.length < 6) {
      return 'La contrasena debe tener al menos 6 caracteres';
    }
    return null;
  },
};

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

const webStyles = {
  container: {
    background: 'linear-gradient(135deg, #E8F5F0 0%, #d4ede5 50%, #E8F5F0 100%)',
    minHeight: '100vh',
  },
  leftPanel: {
    background: 'linear-gradient(180deg, #E8F5F0 0%, #c9e8de 100%)',
  },
  rightPanel: {
    background: 'linear-gradient(145deg, #dff0eb 0%, #e8f5f0 100%)',
  },
  badge: {
    boxShadow: '4px 4px 10px rgba(43, 139, 123, 0.15), -4px -4px 10px rgba(255, 255, 255, 0.9)',
  },
  disclaimerBox: {
    boxShadow: 'inset 3px 3px 6px rgba(43, 139, 123, 0.06), inset -3px -3px 6px rgba(255, 255, 255, 0.9)',
    backdropFilter: 'blur(8px)',
  },
  errorAlert: {
    boxShadow: 'inset 3px 3px 6px rgba(239, 68, 68, 0.1), inset -3px -3px 6px rgba(255, 255, 255, 0.9)',
  },
};

const LogoSection = memo(function LogoSection({ size = 'normal' }: { size?: 'normal' | 'large' }) {
  const isLarge = size === 'large';
  return (
    <YStack alignItems="center" marginBottom={isLarge ? '$5' : '$2'}>
      <Image
        source={require('../../assets/images/logo-nutricrece.png')}
        width={isLarge ? 200 : 120}
        height={isLarge ? 130 : 80}
        resizeMode="contain"
      />
    </YStack>
  );
});

const PageBadge = memo(function PageBadge({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={[styles.badge, isWeb && webStyles.badge as object]}>
      <Feather name={icon as any} size={14} color="#2B8B7B" />
      <Text fontSize={13} fontWeight="600" color="#2B8B7B">
        {text}
      </Text>
    </View>
  );
});

const DisclaimerBox = memo(function DisclaimerBox() {
  return (
    <View style={[styles.disclaimerBox, isWeb && webStyles.disclaimerBox as object]}>
      <XStack gap="$2" alignItems="flex-start" marginBottom="$3">
        <View style={styles.disclaimerIcon}>
          <Feather name="info" size={14} color="#2B8B7B" />
        </View>
        <Text fontSize={12} color="#6B7280" flex={1} lineHeight={18}>
          <Text fontWeight="600" color="#1F2937">Importante:</Text> Esta app es una herramienta preventiva y educativa, no reemplaza un diagnostico medico.
        </Text>
      </XStack>
      <XStack gap="$2" alignItems="flex-start">
        <View style={styles.disclaimerIcon}>
          <Feather name="shield" size={14} color="#2B8B7B" />
        </View>
        <Text fontSize={12} color="#6B7280" flex={1} lineHeight={18}>
          <Text fontWeight="600" color="#1F2937">Tus datos estan seguros.</Text> Nos tomamos muy en serio tu privacidad.
        </Text>
      </XStack>
    </View>
  );
});

const ErrorAlert = memo(function ErrorAlert({ message }: { message: string }) {
  return (
    <Animated.View 
      entering={FadeInDown.duration(300)}
      style={[styles.errorAlert, isWeb && webStyles.errorAlert as object]}
    >
      <XStack gap="$2" alignItems="center">
        <View style={styles.errorIcon}>
          <Feather name="alert-circle" size={16} color="#EF4444" />
        </View>
        <Text color="#DC2626" fontSize={14} flex={1} fontWeight="500">
          {message}
        </Text>
      </XStack>
    </Animated.View>
  );
});

const Footer = memo(function Footer() {
  return (
    <View style={styles.footer}>
      <Text fontSize={12} color="#9CA3AF">
        NutriCrece v1.0.0
      </Text>
    </View>
  );
});

export default function LoginScreen() {
  const emailRef = useRef('');
  const passwordRef = useRef('');
  const passwordInputRef = useRef<RNTextInput>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const { login, setUser } = useAuthStore();
  const media = useMedia();

  const handleEmailChange = useCallback((text: string) => {
    emailRef.current = text;
    if (errors.email) {
      setErrors(prev => ({ ...prev, email: undefined }));
    }
  }, [errors.email]);

  const handlePasswordChange = useCallback((text: string) => {
    passwordRef.current = text;
    if (errors.password) {
      setErrors(prev => ({ ...prev, password: undefined }));
    }
  }, [errors.password]);

  const focusPassword = useCallback(() => {
    passwordInputRef.current?.focus();
  }, []);

  const validateForm = useCallback((): boolean => {
    const emailError = validators.email(emailRef.current);
    const passwordError = validators.password(passwordRef.current);

    if (emailError || passwordError) {
      setErrors({
        email: emailError || undefined,
        password: passwordError || undefined,
      });
      return false;
    }

    return true;
  }, []);

  const handleLogin = useCallback(async () => {
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailRef.current.trim().toLowerCase(),
          password: passwordRef.current,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setErrors({ general: 'Correo electronico o contrasena incorrectos' });
        } else if (response.status === 422) {
          setErrors({ general: 'Por favor verifica los datos ingresados' });
        } else if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta mas tarde.' });
        } else {
          setErrors({ general: 'Error al iniciar sesion. Intenta de nuevo.' });
        }
        return;
      }

      await login({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
      });

      try {
        const userResponse = await appFetch(`${API_BASE_URL}/api/v1/users/me`, {
          headers: {
            Authorization: `Bearer ${data.access_token}`,
            'Content-Type': 'application/json',
          },
        });
        if (userResponse.ok) {
          const userData = await userResponse.json();
          setUser(userData);
        }
      } catch {
        // Continue even if user fetch fails
      }

      router.replace('/(app)/(tabs)/home');
    } catch {
      setErrors({
        general: 'No se pudo conectar. Verifica tu conexion a internet.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [validateForm, login, setUser]);

  const renderForm = () => (
    <YStack gap="$4" width="100%">
      {errors.general && <ErrorAlert message={errors.general} />}

      <YStack gap="$3">
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <AuthInput
            placeholder="Correo electronico"
            icon="mail"
            keyboardType="email-address"
            autoComplete="email"
            error={errors.email}
            onChangeText={handleEmailChange}
            editable={!isLoading}
            onSubmitEditing={focusPassword}
            returnKeyType="next"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <AuthInput
            ref={passwordInputRef}
            placeholder="Contrasena"
            icon="lock"
            secureTextEntry
            autoComplete="password"
            error={errors.password}
            onChangeText={handlePasswordChange}
            editable={!isLoading}
            onSubmitEditing={handleLogin}
            returnKeyType="go"
          />
        </Animated.View>
      </YStack>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <Link href="/(auth)/forgot-password" asChild>
          <Pressable style={styles.forgotPassword} disabled={isLoading}>
            <Text color="#2B8B7B" fontSize={14} fontWeight="600" textAlign="right">
              Olvidaste tu contrasena?
            </Text>
          </Pressable>
        </Link>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <AuthButton
          onPress={handleLogin}
          loading={isLoading}
          loadingText="Iniciando sesion..."
          disabled={isLoading}
          icon="log-in"
        >
          Iniciar Sesion
        </AuthButton>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500).duration(400)}>
        <XStack justifyContent="center" marginTop="$2" gap="$1" alignItems="center">
          <Text color="#5F6B76" fontSize={14}>
            No tienes cuenta?
          </Text>
          <Link href="/(auth)/register" asChild>
            <Pressable style={styles.navLink}>
              <Text color="#2B8B7B" fontSize={14} fontWeight="700">
                Registrate
              </Text>
              <Feather name="arrow-right" size={16} color="#2B8B7B" />
            </Pressable>
          </Link>
        </XStack>
      </Animated.View>
    </YStack>
  );

  // Web layout with split view
  if (isWeb && media.gtMd) {
    return (
      <XStack flex={1} style={webStyles.container as object}>
        {/* Left side - Illustration */}
        <YStack
          flex={1}
          alignItems="center"
          justifyContent="center"
          padding="$6"
          style={webStyles.leftPanel as object}
        >
          <Animated.View entering={FadeIn.duration(600)}>
            <LogoSection size="large" />
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(200).duration(600)}>
            <Image
              source={require('../../assets/images/login-illustration.png')}
              width={550}
              height={440}
              resizeMode="contain"
            />
          </Animated.View>
        </YStack>

        {/* Right side - Form */}
        <YStack
          width={480}
          justifyContent="center"
          alignItems="center"
          paddingHorizontal="$5"
          paddingVertical="$6"
          style={webStyles.rightPanel as object}
        >
          <Animated.View entering={FadeInDown.duration(500)} style={{ width: '100%', alignItems: 'center' }}>
            <AuthCard>
              <YStack gap="$4">
                <LogoSection />
                
                <YStack alignItems="center" marginBottom="$2">
                  <PageBadge icon="heart" text="Bienvenido de vuelta" />
                  <Text fontSize={24} fontWeight="700" color="#1F2937" textAlign="center" marginTop="$3">
                    Iniciar Sesion
                  </Text>
                  <Text fontSize={14} color="#6B7280" textAlign="center" marginTop="$1">
                    Ingresa tus credenciales para continuar
                  </Text>
                </YStack>
                
                {renderForm()}
                
                <DisclaimerBox />
              </YStack>
            </AuthCard>
            <Footer />
          </Animated.View>
        </YStack>
      </XStack>
    );
  }

  // Mobile layout
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <YStack
          flex={1}
          justifyContent="center"
          minHeight="100%"
          padding="$4"
        >
          <LogoSection />
          <AuthCard style={styles.mobileCard}>
            <YStack alignItems="center" marginBottom="$2">
              <PageBadge icon="heart" text="Bienvenido de vuelta" />
              <Text fontSize={21} fontWeight="700" color="#1F2937" textAlign="center" marginTop={6}>
                Iniciar Sesion
              </Text>
              <Text fontSize={14} color="#5F6B76" textAlign="center" marginTop="$1" lineHeight={20}>
                Ingresa tus credenciales para continuar
              </Text>
            </YStack>
            {renderForm()}
            <DisclaimerBox />
          </AuthCard>
          <Footer />
        </YStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5F0',
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: 10,
  },
  mobileCard: {
    alignSelf: 'center',
    padding: 24,
    borderRadius: 24,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#e8f5f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(43, 139, 123, 0.2)',
  },
  errorAlert: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerBox: {
    backgroundColor: 'rgba(232, 245, 240, 0.6)',
    padding: 14,
    borderRadius: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(43, 139, 123, 0.1)',
  },
  disclaimerIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#e8f5f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingBottom: 16,
  },
});
