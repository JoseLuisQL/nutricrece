import { useState, useCallback, useRef, memo, useMemo } from 'react';
import { 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  Pressable,
  TextInput as RNTextInput,
  StyleSheet,
  View,
  Alert,
} from 'react-native';
import { Link, router } from 'expo-router';
import { YStack, Text, XStack, Image, isWeb, useMedia } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { AuthCard, AuthInput, AuthButton } from '@components/auth';
import { useNetworkState } from '@hooks/useNetworkState';
import { useRegistrationStore } from '@stores/registrationStore';
import { appFetch } from '@services/mockBackend';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const validators = {
  fullName: (value: string): string | null => {
    if (!value.trim()) {
      return 'El nombre completo es requerido';
    }
    const words = value.trim().split(/\s+/);
    if (words.length < 2) {
      return 'Ingresa nombre y apellido';
    }
    return null;
  },
  email: (value: string): string | null => {
    if (!value.trim()) {
      return 'El correo electronico es requerido';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      return 'Ingresa un correo electronico valido';
    }
    return null;
  },
  password: (value: string): string | null => {
    if (!value) {
      return 'La contrasena es requerida';
    }
    if (value.length < 8) {
      return 'Minimo 8 caracteres';
    }
    return null;
  },
};

function getPasswordStrength(password: string): { level: number; label: string; color: string } {
  if (!password) return { level: 0, label: '', color: '#E5E7EB' };
  
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { level: 1, label: 'Debil', color: '#EF4444' };
  if (score <= 2) return { level: 2, label: 'Regular', color: '#F59E0B' };
  if (score <= 3) return { level: 3, label: 'Buena', color: '#10B981' };
  return { level: 4, label: 'Excelente', color: '#059669' };
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  terms?: string;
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
  checkbox: {
    boxShadow: 'inset 3px 3px 6px rgba(43, 139, 123, 0.1), inset -3px -3px 6px rgba(255, 255, 255, 0.95)',
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  checkboxChecked: {
    boxShadow: '3px 3px 8px rgba(43, 139, 123, 0.3), -2px -2px 6px rgba(255, 255, 255, 0.2)',
  },
  strengthBar: {
    transition: 'all 0.3s ease',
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

interface PasswordStrengthProps {
  password: string;
}

const PasswordStrength = memo(function PasswordStrength({ password }: PasswordStrengthProps) {
  const strength = useMemo(() => getPasswordStrength(password), [password]);
  
  if (!password) return null;
  
  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.strengthContainer}>
      <View style={styles.strengthBarContainer}>
        {[1, 2, 3, 4].map((level) => (
          <View
            key={level}
            style={[
              styles.strengthBarSegment,
              isWeb && webStyles.strengthBar as object,
              { backgroundColor: level <= strength.level ? strength.color : '#E5E7EB' },
            ]}
          />
        ))}
      </View>
      <Text fontSize={12} fontWeight="600" color={strength.color}>
        {strength.label}
      </Text>
    </Animated.View>
  );
});

interface TermsCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  error?: string;
  disabled?: boolean;
}

const TermsCheckbox = memo(function TermsCheckbox({ 
  checked, 
  onToggle, 
  error,
  disabled 
}: TermsCheckboxProps) {
  return (
    <View style={styles.checkboxWrapper}>
      <Pressable 
        onPress={onToggle} 
        disabled={disabled}
        style={styles.checkboxRow}
      >
        <View style={[
          styles.checkbox,
          isWeb && webStyles.checkbox as object,
          checked && styles.checkboxChecked,
          checked && isWeb && webStyles.checkboxChecked as object,
          error && styles.checkboxError,
        ]}>
          {checked && <Feather name="check" size={16} color="white" />}
        </View>
        <Text style={styles.checkboxLabel}>
          Acepto los <Text style={styles.linkText}>Terminos y Condiciones</Text> y{' '}
          <Text style={styles.linkText}>Politica de Privacidad</Text>
        </Text>
      </Pressable>
      {error && (
        <Animated.View entering={FadeIn.duration(200)} style={styles.checkboxErrorContainer}>
          <Feather name="alert-circle" size={12} color="#EF4444" />
          <Text style={styles.errorTextSmall}>{error}</Text>
        </Animated.View>
      )}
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
        <Text fontSize={12} color="#5F6B76" flex={1} lineHeight={18}>
          <Text fontWeight="600" color="#1F2937">Importante:</Text> Esta app es una herramienta preventiva y educativa, no reemplaza un diagnostico medico.
        </Text>
      </XStack>
      <XStack gap="$2" alignItems="flex-start">
        <View style={styles.disclaimerIcon}>
          <Feather name="shield" size={14} color="#2B8B7B" />
        </View>
        <Text fontSize={12} color="#5F6B76" flex={1} lineHeight={18}>
          <Text fontWeight="600" color="#1F2937">Tus datos estan seguros.</Text> Nos tomamos muy en serio tu privacidad.
        </Text>
      </XStack>
    </View>
  );
});

const ErrorAlert = memo(function ErrorAlert({ message }: { message: string }) {
  return (
    <Animated.View entering={FadeInDown.duration(300)} style={[styles.errorAlert, isWeb && webStyles.errorAlert as object]}>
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

export default function RegisterScreen() {
  const fullNameRef = useRef('');
  const emailRef = useRef('');
  const passwordRef = useRef('');
  const emailInputRef = useRef<RNTextInput>(null);
  const passwordInputRef = useRef<RNTextInput>(null);
  
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const media = useMedia();
  const { isConnected, isInternetReachable } = useNetworkState();
  const { addPendingRegistration, getPendingByEmail } = useRegistrationStore();

  const handleFullNameChange = useCallback((text: string) => {
    fullNameRef.current = text;
    if (errors.fullName) {
      setErrors(prev => ({ ...prev, fullName: undefined }));
    }
  }, [errors.fullName]);

  const handleEmailChange = useCallback((text: string) => {
    emailRef.current = text;
    if (errors.email) {
      setErrors(prev => ({ ...prev, email: undefined }));
    }
  }, [errors.email]);

  const handlePasswordChange = useCallback((text: string) => {
    passwordRef.current = text;
    setPassword(text);
    if (errors.password) {
      setErrors(prev => ({ ...prev, password: undefined }));
    }
  }, [errors.password]);

  const handleTermsToggle = useCallback(() => {
    setTermsAccepted(prev => !prev);
    if (errors.terms) {
      setErrors(prev => ({ ...prev, terms: undefined }));
    }
  }, [errors.terms]);

  const focusEmail = useCallback(() => {
    emailInputRef.current?.focus();
  }, []);

  const focusPassword = useCallback(() => {
    passwordInputRef.current?.focus();
  }, []);

  const validateForm = useCallback((): boolean => {
    const fullNameError = validators.fullName(fullNameRef.current);
    const emailError = validators.email(emailRef.current);
    const passwordError = validators.password(passwordRef.current);
    const termsError = !termsAccepted ? 'Debes aceptar los terminos' : undefined;

    if (fullNameError || emailError || passwordError || termsError) {
      setErrors({
        fullName: fullNameError || undefined,
        email: emailError || undefined,
        password: passwordError || undefined,
        terms: termsError,
      });
      return false;
    }

    return true;
  }, [termsAccepted]);

  const handleRegister = useCallback(async () => {
    setErrors({});

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    const nameParts = fullNameRef.current.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');
    const email = emailRef.current.trim().toLowerCase();

    // Check if offline
    const isOnline = isConnected && (isInternetReachable !== false);

    if (!isOnline) {
      // Check if already pending
      const existingPending = getPendingByEmail(email);
      if (existingPending) {
        setErrors({ email: 'Este registro esta pendiente de sincronizacion' });
        setIsLoading(false);
        return;
      }

      // Save for later sync
      addPendingRegistration({
        email,
        password: passwordRef.current,
        firstName,
        lastName,
        consentGiven: termsAccepted,
      });

      // Show offline message
      if (!isWeb) {
        Alert.alert(
          'Registro guardado',
          'Tu registro se guardó y se completará automáticamente cuando tengas conexión a internet.',
          [{ text: 'Entendido', onPress: () => router.replace('/(auth)/login') }]
        );
      } else {
        router.replace('/(auth)/login');
      }
      setIsLoading(false);
      return;
    }

    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password: passwordRef.current,
          first_name: firstName,
          last_name: lastName,
          consent_given: termsAccepted,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 400 && data.detail === 'Email already registered') {
          setErrors({ email: 'Este correo ya esta registrado' });
        } else if (response.status === 409) {
          setErrors({ email: 'Este correo ya esta registrado' });
        } else if (response.status === 422) {
          setErrors({ general: 'Verifica los datos ingresados' });
        } else if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta mas tarde.' });
        } else {
          setErrors({ general: data.detail || 'Error al crear la cuenta' });
        }
        return;
      }

      router.replace('/(auth)/login');
    } catch {
      // Network error - save for offline sync
      const existingPending = getPendingByEmail(email);
      if (!existingPending) {
        addPendingRegistration({
          email,
          password: passwordRef.current,
          firstName,
          lastName,
          consentGiven: termsAccepted,
        });
      }

      if (!isWeb) {
        Alert.alert(
          'Sin conexion',
          'Tu registro se guardó y se completará automáticamente cuando tengas conexión a internet.',
          [{ text: 'Entendido', onPress: () => router.replace('/(auth)/login') }]
        );
      } else {
        setErrors({
          general: 'Registro guardado. Se sincronizará cuando tengas conexión.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [validateForm, termsAccepted, isConnected, isInternetReachable, addPendingRegistration, getPendingByEmail]);

  const renderForm = () => (
    <YStack gap="$3" width="100%">
      {errors.general && <ErrorAlert message={errors.general} />}

      <YStack gap="$3">
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <AuthInput
            placeholder="Nombre Completo"
            icon="user"
            autoCapitalize="words"
            autoComplete="name"
            error={errors.fullName}
            onChangeText={handleFullNameChange}
            editable={!isLoading}
            onSubmitEditing={focusEmail}
            returnKeyType="next"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <AuthInput
            ref={emailInputRef}
            placeholder="Correo Electronico"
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

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <AuthInput
            ref={passwordInputRef}
            placeholder="Crear Contrasena"
            icon="lock"
            secureTextEntry
            autoComplete="new-password"
            error={errors.password}
            onChangeText={handlePasswordChange}
            editable={!isLoading}
            onSubmitEditing={handleRegister}
            returnKeyType="go"
          />
          <PasswordStrength password={password} />
        </Animated.View>
      </YStack>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <TermsCheckbox
          checked={termsAccepted}
          onToggle={handleTermsToggle}
          error={errors.terms}
          disabled={isLoading}
        />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500).duration(400)}>
        <AuthButton
          onPress={handleRegister}
          loading={isLoading}
          loadingText="Creando cuenta..."
          disabled={isLoading}
          icon="user-check"
          style={{ marginTop: 8 }}
        >
          Registrarme
        </AuthButton>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(600).duration(400)}>
        <XStack justifyContent="center" marginTop="$2" gap="$1" alignItems="center">
          <Text color="#5F6B76" fontSize={14}>
            Ya tienes cuenta?
          </Text>
          <Link href="/(auth)/login" asChild>
            <Pressable style={styles.navLink}>
              <Text color="#2B8B7B" fontSize={14} fontWeight="700">
                Inicia Sesion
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
          <ScrollView 
            contentContainerStyle={styles.webScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View entering={FadeInDown.duration(500)} style={{ width: '100%', alignItems: 'center' }}>
              <AuthCard>
                <YStack gap="$4">
                  <LogoSection />
                  
                  <YStack alignItems="center" marginBottom="$2">
                    <PageBadge icon="user-plus" text="Crear cuenta" />
                    <Text fontSize={24} fontWeight="700" color="#1F2937" textAlign="center" marginTop="$3">
                      Registro
                    </Text>
                    <Text fontSize={14} color="#6B7280" textAlign="center" marginTop="$1">
                      Completa tus datos para comenzar
                    </Text>
                  </YStack>
                  
                  {renderForm()}
                  
                  <DisclaimerBox />
                </YStack>
              </AuthCard>
              <Footer />
            </Animated.View>
          </ScrollView>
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
              <PageBadge icon="user-plus" text="Crear cuenta" />
              <Text fontSize={21} fontWeight="700" color="#1F2937" textAlign="center" marginTop={6}>
                Registro
              </Text>
              <Text fontSize={14} color="#5F6B76" textAlign="center" marginTop="$1" lineHeight={20}>
                Completa tus datos para comenzar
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
  webScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24,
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
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  strengthBarContainer: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    height: 6,
  },
  strengthBarSegment: {
    flex: 1,
    borderRadius: 3,
    backgroundColor: '#E5E7EB',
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
  checkboxWrapper: {
    marginTop: 8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f5f3',
    borderWidth: 2,
    borderColor: '#D1D5DB',
  },
  checkboxChecked: {
    backgroundColor: '#2B8B7B',
    borderColor: '#2B8B7B',
  },
  checkboxError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF8F8',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 22,
  },
  linkText: {
    color: '#2B8B7B',
    fontWeight: '600',
  },
  checkboxErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginLeft: 42,
  },
  errorTextSmall: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '500',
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
