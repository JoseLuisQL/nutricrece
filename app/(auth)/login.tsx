import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { Link, router } from 'expo-router';
import { YStack, Text, XStack, Spinner } from 'tamagui';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { useAuthStore } from '@stores/authStore';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

interface LoginError {
  message: string;
  field?: 'email' | 'password' | 'general';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const { login } = useAuthStore();

  const validateForm = (): boolean => {
    if (!email.trim()) {
      setError({ message: 'El correo electrónico es requerido', field: 'email' });
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError({ message: 'Por favor ingresa un correo electrónico válido', field: 'email' });
      return false;
    }

    if (!password) {
      setError({ message: 'La contraseña es requerida', field: 'password' });
      return false;
    }

    return true;
  };

  const handleLogin = async () => {
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setError({ message: 'Correo electrónico o contraseña incorrectos', field: 'general' });
        } else if (response.status === 422) {
          const detail = data.detail;
          if (Array.isArray(detail) && detail.length > 0) {
            const firstError = detail[0];
            const field = firstError.loc?.includes('email') ? 'email' : 'password';
            setError({ message: 'Por favor verifica los datos ingresados', field });
          } else {
            setError({ message: 'Por favor verifica los datos ingresados', field: 'general' });
          }
        } else {
          setError({ message: 'Error al iniciar sesión. Por favor intenta de nuevo.', field: 'general' });
        }
        return;
      }

      // Store tokens and navigate to app
      await login({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
      });

      router.replace('/(app)/(tabs)/home');
    } catch (_err) {
      setError({
        message: 'No se pudo conectar con el servidor. Por favor verifica tu conexión.',
        field: 'general'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <YStack
        flex={1}
        backgroundColor="$background"
        padding="$4"
        justifyContent="center"
      >
        <YStack gap="$4" maxWidth={400} width="100%" alignSelf="center">
          {/* Header */}
          <YStack gap="$2" alignItems="center" marginBottom="$4">
            <Text
              fontSize="$8"
              fontWeight="700"
              color="$primary"
              fontFamily="$heading"
            >
              NutriCrece
            </Text>
            <Text fontSize="$4" color="$textSecondary">
              Iniciar Sesión
            </Text>
          </YStack>

          {/* General Error Message */}
          {error?.field === 'general' && (
            <YStack
              backgroundColor="$dangerBackground"
              padding="$3"
              borderRadius="$2"
              borderWidth={1}
              borderColor="$danger"
            >
              <Text color="$danger" fontSize="$2" textAlign="center">
                {error.message}
              </Text>
            </YStack>
          )}

          {/* Form */}
          <YStack gap="$3">
            <Input
              type="email"
              label="Correo electrónico"
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error?.field === 'email') setError(null);
              }}
              error={error?.field === 'email'}
              errorMessage={error?.field === 'email' ? error.message : undefined}
              autoComplete="email"
              fullWidth
              disabled={isLoading}
            />

            <Input
              type="password"
              label="Contraseña"
              placeholder="Tu contraseña"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error?.field === 'password') setError(null);
              }}
              error={error?.field === 'password'}
              errorMessage={error?.field === 'password' ? error.message : undefined}
              autoComplete="password"
              fullWidth
              disabled={isLoading}
            />
          </YStack>

          {/* Login Button */}
          <Button
            variant="primary"
            size="large"
            fullWidth
            onPress={handleLogin}
            disabled={isLoading}
            marginTop="$2"
          >
            {isLoading ? (
              <XStack gap="$2" alignItems="center">
                <Spinner size="small" color="$white" />
                <Text color="$white" fontWeight="600">
                  Iniciando sesión...
                </Text>
              </XStack>
            ) : (
              'Iniciar Sesión'
            )}
          </Button>

          {/* Register Link */}
          <XStack justifyContent="center" marginTop="$4" gap="$1">
            <Text color="$textSecondary" fontSize="$3">
              ¿No tienes una cuenta?
            </Text>
            <Link href="/(auth)/register" asChild>
              <Text
                color="$primary"
                fontSize="$3"
                fontWeight="600"
                pressStyle={{ opacity: 0.7 }}
              >
                Regístrate
              </Text>
            </Link>
          </XStack>
        </YStack>
      </YStack>
    </KeyboardAvoidingView>
  );
}
