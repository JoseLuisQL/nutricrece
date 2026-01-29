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
import { YStack, Text, XStack, Spinner, Image, isWeb, useMedia } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '@stores/authStore';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryHover: '#247A6B',
  primaryLight: '#E8F5F0',
  primaryLighter: '#D4EDE5',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  borderLight: 'rgba(43, 139, 123, 0.15)',
  error: '#EF4444',
  errorBg: '#FEF2F2',
};

// Validation utilities
const validators = {
  email: (value: string): string | null => {
    if (!value.trim()) {
      return 'El correo electrónico es requerido';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      return 'Por favor ingresa un correo electrónico válido';
    }
    return null;
  },
  password: (value: string): string | null => {
    if (!value) {
      return 'La contraseña es requerida';
    }
    if (value.length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres';
    }
    return null;
  },
};

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

// Memoized Input Component using uncontrolled pattern
interface LoginInputProps {
  placeholder: string;
  iconName: 'user' | 'lock';
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences';
  autoComplete?: 'email' | 'password';
  error?: string;
  onChangeText: (text: string) => void;
  defaultValue?: string;
  editable?: boolean;
  inputRef?: React.RefObject<RNTextInput | null>;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go';
}

const LoginInput = memo(function LoginInput({
  placeholder,
  iconName,
  secureTextEntry: initialSecure = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoComplete,
  error,
  onChangeText,
  defaultValue = '',
  editable = true,
  inputRef,
  onSubmitEditing,
  returnKeyType,
}: LoginInputProps) {
  const [isSecure, setIsSecure] = useState(initialSecure);
  const [isFocused, setIsFocused] = useState(false);

  const toggleSecure = useCallback(() => {
    setIsSecure(prev => !prev);
  }, []);

  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  return (
    <View style={styles.inputWrapper}>
      <View 
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          error && styles.inputContainerError,
        ]}
      >
        <View style={styles.iconContainer}>
          <Feather name={iconName} size={20} color="#9CA3AF" />
        </View>
        <RNTextInput
          ref={inputRef}
          style={styles.textInput}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          defaultValue={defaultValue}
          onChangeText={onChangeText}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          blurOnSubmit={returnKeyType === 'done' || returnKeyType === 'go'}
        />
        {initialSecure && (
          <Pressable onPress={toggleSecure} style={styles.eyeButton} hitSlop={8}>
            <Feather 
              name={isSecure ? 'eye' : 'eye-off'} 
              size={20} 
              color="#9CA3AF" 
            />
          </Pressable>
        )}
      </View>
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  );
});

// Memoized Disclaimer Component - Minimal design
const DisclaimerBox = memo(function DisclaimerBox() {
  return (
    <XStack
      paddingVertical="$3"
      paddingHorizontal="$2"
      gap="$2"
      alignItems="center"
      marginTop="$4"
    >
      <Feather name="info" size={16} color="#6B7280" />
      <Text fontSize={12} color="#6B7280" flex={1} lineHeight={18}>
        <Text fontWeight="600">Importante:</Text> Esta aplicación es una herramienta preventiva y educativa. NO reemplaza un diagnóstico médico profesional.
      </Text>
    </XStack>
  );
});

// Memoized Logo Component
const LogoSection = memo(function LogoSection() {
  return (
    <YStack alignItems="center" marginBottom="$4">
      <Image
        source={require('../../assets/images/logo-nutricrece.png')}
        width={180}
        height={120}
        resizeMode="contain"
      />
      <Text fontSize={15} color="#6B7280" marginTop="$2">
        Salud y prevención para tu familia.
      </Text>
    </YStack>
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
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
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
          setErrors({ general: 'Correo electrónico o contraseña incorrectos' });
        } else if (response.status === 422) {
          setErrors({ general: 'Por favor verifica los datos ingresados' });
        } else if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta más tarde.' });
        } else {
          setErrors({ general: 'Error al iniciar sesión. Intenta de nuevo.' });
        }
        return;
      }

      await login({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
      });

      // Fetch user profile
      try {
        const userResponse = await fetch(`${API_BASE_URL}/api/v1/users/me`, {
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
        // Continue even if user fetch fails - tokens are valid
      }

      router.replace('/(app)/(tabs)/home');
    } catch (_err) {
      setErrors({
        general: 'No se pudo conectar. Verifica tu conexión a internet.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [validateForm, login, setUser]);

  const renderForm = () => (
    <YStack gap="$3" width="100%" maxWidth={400} alignSelf="center" padding="$5">
      <LogoSection />

      {errors.general && (
        <YStack
          backgroundColor="#FEF2F2"
          padding="$3"
          borderRadius={12}
          borderWidth={1}
          borderColor="#EF4444"
        >
          <XStack gap="$2" alignItems="center">
            <Feather name="alert-circle" size={18} color="#EF4444" />
            <Text color="#DC2626" fontSize={14} flex={1}>
              {errors.general}
            </Text>
          </XStack>
        </YStack>
      )}

      <YStack gap="$3">
        <LoginInput
          placeholder="Correo electrónico o Teléfono"
          iconName="user"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
          onChangeText={handleEmailChange}
          editable={!isLoading}
          onSubmitEditing={focusPassword}
          returnKeyType="next"
        />

        <LoginInput
          placeholder="Contraseña"
          iconName="lock"
          secureTextEntry
          autoComplete="password"
          error={errors.password}
          onChangeText={handlePasswordChange}
          editable={!isLoading}
          inputRef={passwordInputRef}
          onSubmitEditing={handleLogin}
          returnKeyType="go"
        />
      </YStack>

      <Pressable 
        onPress={handleLogin} 
        disabled={isLoading} 
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.primaryButtonPressed,
          isLoading && styles.buttonDisabled,
        ]}
      >
        {isLoading ? (
          <XStack gap="$2" alignItems="center">
            <Spinner size="small" color="white" />
            <Text color="white" fontWeight="600" fontSize={15}>
              Iniciando sesión...
            </Text>
          </XStack>
        ) : (
          <Text color="white" fontWeight="700" fontSize={16} textTransform="uppercase">
            Iniciar Sesión
          </Text>
        )}
      </Pressable>

      <Link href="/(auth)/register" asChild>
        <Pressable>
          {({ pressed }) => (
            <View style={[
              styles.outlineButton,
              pressed && styles.outlineButtonPressed,
            ]}>
              <Text style={styles.outlineButtonText}>
                Crear mi cuenta
              </Text>
              <Text style={styles.outlineButtonSubtext}>
                (SOY PADRE/MADRE)
              </Text>
            </View>
          )}
        </Pressable>
      </Link>

      <DisclaimerBox />
    </YStack>
  );

  // Web layout with split view
  if (isWeb && media.gtMd) {
    return (
      <XStack flex={1} backgroundColor="#E8F5F0">
        {/* Left side - Illustration */}
        <YStack
          flex={1}
          backgroundColor="#E8F5F0"
          alignItems="center"
          justifyContent="center"
          padding="$8"
        >
          {/* Logo for web left side */}
          <YStack alignItems="center" marginBottom="$6">
            <Image
              source={require('../../assets/images/logo-nutricrece.png')}
              width={200}
              height={140}
              resizeMode="contain"
            />
            <Text fontSize={16} color="#6B7280" marginTop="$2">
              Salud y prevención para tu familia.
            </Text>
          </YStack>
          
          <Image
            source={require('../../assets/images/login-illustration.png')}
            width={500}
            height={400}
            resizeMode="contain"
          />
        </YStack>

        {/* Right side - Form */}
        <YStack
          width={420}
          backgroundColor="#D4EDE5"
          justifyContent="center"
          paddingHorizontal="$5"
          paddingVertical="$6"
        >
          <YStack gap="$3" width="100%">
            {errors.general && (
              <YStack
                backgroundColor="#FEF2F2"
                padding="$3"
                borderRadius={12}
                borderWidth={1}
                borderColor="#EF4444"
              >
                <XStack gap="$2" alignItems="center">
                  <Feather name="alert-circle" size={18} color="#EF4444" />
                  <Text color="#DC2626" fontSize={14} flex={1}>
                    {errors.general}
                  </Text>
                </XStack>
              </YStack>
            )}

            <YStack gap="$3">
              <LoginInput
                placeholder="Correo electrónico o Teléfono"
                iconName="user"
                keyboardType="email-address"
                autoComplete="email"
                error={errors.email}
                onChangeText={handleEmailChange}
                editable={!isLoading}
                onSubmitEditing={focusPassword}
                returnKeyType="next"
              />

              <LoginInput
                placeholder="Contraseña"
                iconName="lock"
                secureTextEntry
                autoComplete="password"
                error={errors.password}
                onChangeText={handlePasswordChange}
                editable={!isLoading}
                inputRef={passwordInputRef}
                onSubmitEditing={handleLogin}
                returnKeyType="go"
              />
            </YStack>

            <Pressable 
              onPress={handleLogin} 
              disabled={isLoading} 
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
                isLoading && styles.buttonDisabled,
              ]}
            >
              {isLoading ? (
                <XStack gap="$2" alignItems="center">
                  <Spinner size="small" color="white" />
                  <Text color="white" fontWeight="600" fontSize={15}>
                    Iniciando sesión...
                  </Text>
                </XStack>
              ) : (
                <Text color="white" fontWeight="700" fontSize={16} textTransform="uppercase">
                  Iniciar Sesión
                </Text>
              )}
            </Pressable>

            <Link href="/(auth)/register" asChild>
              <Pressable>
                {({ pressed }) => (
                  <View style={[
                    styles.outlineButton,
                    pressed && styles.outlineButtonPressed,
                  ]}>
                    <Text style={styles.outlineButtonText}>
                      Crear mi cuenta
                    </Text>
                  </View>
                )}
              </Pressable>
            </Link>

            {/* Disclaimer for web */}
            <YStack
              backgroundColor="#FFFFFF"
              padding="$3"
              borderRadius={12}
              marginTop="$3"
            >
              <XStack gap="$2" alignItems="flex-start">
                <Feather name="info" size={16} color="#2B8B7B" style={{ marginTop: 2 }} />
                <Text fontSize={12} color="#6B7280" flex={1} lineHeight={18}>
                  <Text fontWeight="600" color="#1F2937">Importante:</Text> Esta aplicación es una herramienta preventiva y educativa. NO reemplaza un diagnóstico médico profesional. Consulta siempre a tu centro de salud.
                </Text>
              </XStack>
            </YStack>
          </YStack>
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
          backgroundColor="#E8F5F0"
          justifyContent="center"
          minHeight="100%"
        >
          {renderForm()}
        </YStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
  },
  inputWrapper: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 52,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  inputContainerFocused: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  inputContainerError: {
    borderColor: COLORS.error,
    borderWidth: 1,
  },
  iconContainer: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 12,
    ...(Platform.OS === 'web' ? {
      outline: 'none',
      border: 'none',
      background: 'transparent',
    } : {}),
  },
  eyeButton: {
    padding: 8,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 25,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.primaryHover,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  outlineButton: {
    backgroundColor: COLORS.white,
    borderRadius: 25,
    height: 58,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  outlineButtonPressed: {
    backgroundColor: COLORS.primaryLight,
    transform: [{ scale: 0.98 }],
  },
  outlineButtonText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
    textTransform: 'uppercase',
  },
  outlineButtonSubtext: {
    color: COLORS.primary,
    fontSize: 11,
    marginTop: 2,
  },
});
