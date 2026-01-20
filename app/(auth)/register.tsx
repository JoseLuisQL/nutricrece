import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { YStack, Text, XStack, Spinner, Checkbox, Label } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

type FieldName = 'email' | 'password' | 'confirmPassword' | 'firstName' | 'lastName' | 'consent' | 'general';

interface RegisterError {
  message: string;
  field?: FieldName;
}

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<RegisterError | null>(null);

  const validateForm = (): boolean => {
    if (!firstName.trim()) {
      setError({ message: 'El nombre es requerido', field: 'firstName' });
      return false;
    }

    if (!lastName.trim()) {
      setError({ message: 'El apellido es requerido', field: 'lastName' });
      return false;
    }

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

    if (password.length < 8) {
      setError({ message: 'La contraseña debe tener al menos 8 caracteres', field: 'password' });
      return false;
    }

    if (!confirmPassword) {
      setError({ message: 'Por favor confirma tu contraseña', field: 'confirmPassword' });
      return false;
    }

    if (password !== confirmPassword) {
      setError({ message: 'Las contraseñas no coinciden', field: 'confirmPassword' });
      return false;
    }

    if (!consentGiven) {
      setError({ message: 'Debes aceptar los términos y condiciones para continuar', field: 'consent' });
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setError({ message: 'Este correo electrónico ya está registrado', field: 'email' });
        } else if (response.status === 422) {
          const detail = data.detail;
          if (Array.isArray(detail) && detail.length > 0) {
            const firstError = detail[0];
            const loc = firstError.loc || [];
            let field: FieldName = 'general';
            if (loc.includes('email')) field = 'email';
            else if (loc.includes('password')) field = 'password';
            else if (loc.includes('first_name')) field = 'firstName';
            else if (loc.includes('last_name')) field = 'lastName';
            setError({ message: 'Por favor verifica los datos ingresados', field });
          } else {
            setError({ message: 'Por favor verifica los datos ingresados', field: 'general' });
          }
        } else {
          setError({ message: 'Error al crear la cuenta. Por favor intenta de nuevo.', field: 'general' });
        }
        return;
      }

      // Registration successful, navigate to login
      router.replace('/(auth)/login');
    } catch (_err) {
      setError({
        message: 'No se pudo conectar con el servidor. Por favor verifica tu conexión.',
        field: 'general'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const clearFieldError = (field: FieldName) => {
    if (error?.field === field) {
      setError(null);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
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
                Crear Cuenta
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
              <XStack gap="$3">
                <YStack flex={1}>
                  <Input
                    label="Nombre"
                    placeholder="Tu nombre"
                    value={firstName}
                    onChangeText={(text) => {
                      setFirstName(text);
                      clearFieldError('firstName');
                    }}
                    error={error?.field === 'firstName'}
                    errorMessage={error?.field === 'firstName' ? error.message : undefined}
                    autoComplete="given-name"
                    fullWidth
                    disabled={isLoading}
                  />
                </YStack>
                <YStack flex={1}>
                  <Input
                    label="Apellido"
                    placeholder="Tu apellido"
                    value={lastName}
                    onChangeText={(text) => {
                      setLastName(text);
                      clearFieldError('lastName');
                    }}
                    error={error?.field === 'lastName'}
                    errorMessage={error?.field === 'lastName' ? error.message : undefined}
                    autoComplete="family-name"
                    fullWidth
                    disabled={isLoading}
                  />
                </YStack>
              </XStack>

              <Input
                type="email"
                label="Correo electrónico"
                placeholder="tucorreo@ejemplo.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearFieldError('email');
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
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  clearFieldError('password');
                }}
                error={error?.field === 'password'}
                errorMessage={error?.field === 'password' ? error.message : undefined}
                autoComplete="new-password"
                fullWidth
                disabled={isLoading}
              />

              <Input
                type="password"
                label="Confirmar contraseña"
                placeholder="Repite tu contraseña"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  clearFieldError('confirmPassword');
                }}
                error={error?.field === 'confirmPassword'}
                errorMessage={error?.field === 'confirmPassword' ? error.message : undefined}
                autoComplete="new-password"
                fullWidth
                disabled={isLoading}
              />

              {/* GDPR Consent Checkbox */}
              <YStack gap="$2" marginTop="$2">
                <XStack
                  alignItems="flex-start"
                  gap="$2"
                  pressStyle={{ opacity: 0.7 }}
                  onPress={() => {
                    setConsentGiven(!consentGiven);
                    clearFieldError('consent');
                  }}
                >
                  <Checkbox
                    id="consent"
                    checked={consentGiven}
                    onCheckedChange={(checked) => {
                      setConsentGiven(checked === true);
                      clearFieldError('consent');
                    }}
                    disabled={isLoading}
                    borderColor={error?.field === 'consent' ? '$danger' : '$borderColor'}
                  >
                    <Checkbox.Indicator>
                      <Feather name="check" size={16} color="$primary" />
                    </Checkbox.Indicator>
                  </Checkbox>
                  <Label
                    htmlFor="consent"
                    flex={1}
                    fontSize="$2"
                    color="$textSecondary"
                    pressStyle={{ opacity: 0.7 }}
                  >
                    Acepto los términos y condiciones y la política de privacidad.
                    Autorizo el procesamiento de mis datos personales y los de mi
                    hijo/a de acuerdo con el GDPR.
                  </Label>
                </XStack>
                {error?.field === 'consent' && (
                  <Text fontSize="$1" color="$danger">
                    {error.message}
                  </Text>
                )}
              </YStack>
            </YStack>

            {/* Register Button */}
            <Button
              variant="primary"
              size="large"
              fullWidth
              onPress={handleRegister}
              disabled={isLoading}
              marginTop="$2"
            >
              {isLoading ? (
                <XStack gap="$2" alignItems="center">
                  <Spinner size="small" color="$white" />
                  <Text color="$white" fontWeight="600">
                    Creando cuenta...
                  </Text>
                </XStack>
              ) : (
                'Crear Cuenta'
              )}
            </Button>

            {/* Login Link */}
            <XStack justifyContent="center" marginTop="$4" gap="$1">
              <Text color="$textSecondary" fontSize="$3">
                ¿Ya tienes una cuenta?
              </Text>
              <Link href="/(auth)/login" asChild>
                <Text
                  color="$primary"
                  fontSize="$3"
                  fontWeight="600"
                  pressStyle={{ opacity: 0.7 }}
                >
                  Inicia Sesión
                </Text>
              </Link>
            </XStack>
          </YStack>
        </YStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
