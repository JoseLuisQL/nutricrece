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
import { AuthCard, AuthInput, AuthButton } from '@components/auth';
import { appFetch } from '@services/mockBackend';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

type Step = 'email' | 'code' | 'success';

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
  code: (value: string): string | null => {
    if (!value.trim()) {
      return 'El codigo es requerido';
    }
    if (value.length !== 6 || !/^\d+$/.test(value)) {
      return 'El codigo debe ser de 6 digitos';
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

interface FormErrors {
  email?: string;
  code?: string;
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
  infoBox: {
    boxShadow: 'inset 3px 3px 6px rgba(43, 139, 123, 0.06), inset -3px -3px 6px rgba(255, 255, 255, 0.9)',
    backdropFilter: 'blur(8px)',
  },
  errorAlert: {
    boxShadow: 'inset 3px 3px 6px rgba(239, 68, 68, 0.1), inset -3px -3px 6px rgba(255, 255, 255, 0.9)',
  },
  successAlert: {
    boxShadow: 'inset 3px 3px 6px rgba(16, 185, 129, 0.1), inset -3px -3px 6px rgba(255, 255, 255, 0.9)',
  },
};

const LogoSection = memo(function LogoSection({ size = 'normal' }: { size?: 'normal' | 'large' }) {
  const isLarge = size === 'large';
  return (
    <YStack alignItems="center" marginBottom={isLarge ? '$5' : '$3'}>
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

const SuccessAlert = memo(function SuccessAlert({ message }: { message: string }) {
  return (
    <Animated.View 
      entering={FadeInDown.duration(300)}
      style={[styles.successAlert, isWeb && webStyles.successAlert as object]}
    >
      <XStack gap="$2" alignItems="center">
        <View style={styles.successIcon}>
          <Feather name="check-circle" size={16} color="#10B981" />
        </View>
        <Text color="#059669" fontSize={14} flex={1} fontWeight="500">
          {message}
        </Text>
      </XStack>
    </Animated.View>
  );
});

const InfoBox = memo(function InfoBox({ message }: { message: string }) {
  return (
    <View style={[styles.infoBox, isWeb && webStyles.infoBox as object]}>
      <XStack gap="$2" alignItems="flex-start">
        <View style={styles.infoIcon}>
          <Feather name="info" size={14} color="#2B8B7B" />
        </View>
        <Text fontSize={12} color="#6B7280" flex={1} lineHeight={18}>
          {message}
        </Text>
      </XStack>
    </View>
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

export default function ForgotPasswordScreen() {
  const emailRef = useRef('');
  const codeRef = useRef('');
  const passwordRef = useRef('');
  const codeInputRef = useRef<RNTextInput>(null);
  const passwordInputRef = useRef<RNTextInput>(null);
  
  const [step, setStep] = useState<Step>('email');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [successMessage, setSuccessMessage] = useState('');
  const media = useMedia();

  const handleEmailChange = useCallback((text: string) => {
    emailRef.current = text;
    if (errors.email) {
      setErrors(prev => ({ ...prev, email: undefined }));
    }
  }, [errors.email]);

  const handleCodeChange = useCallback((text: string) => {
    codeRef.current = text;
    if (errors.code) {
      setErrors(prev => ({ ...prev, code: undefined }));
    }
  }, [errors.code]);

  const handlePasswordChange = useCallback((text: string) => {
    passwordRef.current = text;
    if (errors.password) {
      setErrors(prev => ({ ...prev, password: undefined }));
    }
  }, [errors.password]);

  const focusPassword = useCallback(() => {
    passwordInputRef.current?.focus();
  }, []);

  const handleRequestCode = useCallback(async () => {
    setErrors({});
    setSuccessMessage('');

    const emailError = validators.email(emailRef.current);
    if (emailError) {
      setErrors({ email: emailError });
      return;
    }

    setIsLoading(true);

    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailRef.current.trim().toLowerCase(),
        }),
      });

      if (!response.ok) {
        if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta mas tarde.' });
        } else {
          setErrors({ general: 'Error al enviar el codigo. Intenta de nuevo.' });
        }
        return;
      }

      setSuccessMessage('Codigo enviado a tu correo electronico');
      setStep('code');
    } catch {
      setErrors({
        general: 'No se pudo conectar. Verifica tu conexion a internet.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleResetPassword = useCallback(async () => {
    setErrors({});
    setSuccessMessage('');

    const codeError = validators.code(codeRef.current);
    const passwordError = validators.password(passwordRef.current);

    if (codeError || passwordError) {
      setErrors({
        code: codeError || undefined,
        password: passwordError || undefined,
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailRef.current.trim().toLowerCase(),
          code: codeRef.current.trim(),
          new_password: passwordRef.current,
        }),
      });

      if (!response.ok) {
        if (response.status === 400) {
          setErrors({ general: 'Codigo invalido o expirado' });
        } else if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta mas tarde.' });
        } else {
          setErrors({ general: 'Error al restablecer la contrasena.' });
        }
        return;
      }

      setStep('success');
    } catch {
      setErrors({
        general: 'No se pudo conectar. Verifica tu conexion a internet.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleGoToLogin = useCallback(() => {
    router.replace('/(auth)/login');
  }, []);

  const renderEmailStep = () => (
    <YStack gap="$4" width="100%">
      {errors.general && <ErrorAlert message={errors.general} />}

      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <AuthInput
          placeholder="Correo electronico"
          icon="mail"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
          onChangeText={handleEmailChange}
          editable={!isLoading}
          onSubmitEditing={handleRequestCode}
          returnKeyType="go"
        />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <InfoBox message="Ingresa tu correo electronico y te enviaremos un codigo de 6 digitos para restablecer tu contrasena." />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <AuthButton
          onPress={handleRequestCode}
          loading={isLoading}
          loadingText="Enviando codigo..."
          disabled={isLoading}
          icon="send"
        >
          Enviar Codigo
        </AuthButton>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <XStack justifyContent="center" marginTop="$3" gap="$1" alignItems="center">
          <Text color="#6B7280" fontSize={14}>
            Recordaste tu contrasena?
          </Text>
          <Link href="/(auth)/login" asChild>
            <Pressable style={styles.navLink}>
              <Text color="#2B8B7B" fontSize={14} fontWeight="700">
                Iniciar Sesion
              </Text>
              <Feather name="arrow-right" size={16} color="#2B8B7B" />
            </Pressable>
          </Link>
        </XStack>
      </Animated.View>
    </YStack>
  );

  const renderCodeStep = () => (
    <YStack gap="$4" width="100%">
      {errors.general && <ErrorAlert message={errors.general} />}
      {successMessage && <SuccessAlert message={successMessage} />}

      <YStack gap="$3">
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <AuthInput
            ref={codeInputRef}
            placeholder="Codigo de 6 digitos"
            icon="hash"
            keyboardType="number-pad"
            maxLength={6}
            error={errors.code}
            onChangeText={handleCodeChange}
            editable={!isLoading}
            onSubmitEditing={focusPassword}
            returnKeyType="next"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <AuthInput
            ref={passwordInputRef}
            placeholder="Nueva contrasena"
            icon="lock"
            secureTextEntry
            autoComplete="new-password"
            error={errors.password}
            onChangeText={handlePasswordChange}
            editable={!isLoading}
            onSubmitEditing={handleResetPassword}
            returnKeyType="go"
          />
        </Animated.View>
      </YStack>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <InfoBox message="Ingresa el codigo de 6 digitos que enviamos a tu correo y tu nueva contrasena (minimo 8 caracteres)." />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)}>
        <AuthButton
          onPress={handleResetPassword}
          loading={isLoading}
          loadingText="Restableciendo..."
          disabled={isLoading}
          icon="check"
        >
          Restablecer Contrasena
        </AuthButton>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500).duration(400)}>
        <Pressable 
          style={styles.resendLink}
          onPress={handleRequestCode}
          disabled={isLoading}
        >
          <Feather name="refresh-cw" size={14} color="#2B8B7B" />
          <Text color="#2B8B7B" fontSize={14} fontWeight="600">
            Reenviar codigo
          </Text>
        </Pressable>
      </Animated.View>
    </YStack>
  );

  const renderSuccessStep = () => (
    <YStack gap="$4" width="100%" alignItems="center">
      <Animated.View entering={FadeIn.duration(500)}>
        <View style={styles.successIconLarge}>
          <Feather name="check-circle" size={64} color="#10B981" />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <YStack alignItems="center" gap="$2">
          <Text fontSize={20} fontWeight="700" color="#1F2937" textAlign="center">
            Contrasena Restablecida
          </Text>
          <Text fontSize={14} color="#6B7280" textAlign="center">
            Tu contrasena ha sido actualizada correctamente.
          </Text>
        </YStack>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).duration(400)} style={{ width: '100%' }}>
        <AuthButton
          onPress={handleGoToLogin}
          icon="log-in"
        >
          Iniciar Sesion
        </AuthButton>
      </Animated.View>
    </YStack>
  );

  const getStepTitle = () => {
    switch (step) {
      case 'email':
        return 'Recuperar Contrasena';
      case 'code':
        return 'Verificar Codigo';
      case 'success':
        return 'Listo!';
    }
  };

  const getStepSubtitle = () => {
    switch (step) {
      case 'email':
        return 'Te enviaremos un codigo de recuperacion';
      case 'code':
        return 'Ingresa el codigo y tu nueva contrasena';
      case 'success':
        return '';
    }
  };

  const renderCurrentStep = () => {
    switch (step) {
      case 'email':
        return renderEmailStep();
      case 'code':
        return renderCodeStep();
      case 'success':
        return renderSuccessStep();
    }
  };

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
                  <PageBadge icon="key" text="Recuperacion" />
                  <Text fontSize={24} fontWeight="700" color="#1F2937" textAlign="center" marginTop="$3">
                    {getStepTitle()}
                  </Text>
                  {getStepSubtitle() && (
                    <Text fontSize={14} color="#6B7280" textAlign="center" marginTop="$1">
                      {getStepSubtitle()}
                    </Text>
                  )}
                </YStack>
                
                {renderCurrentStep()}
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
          padding="$5"
        >
          <LogoSection />
          <AuthCard style={{ alignSelf: 'center' }}>
            <YStack alignItems="center" marginBottom="$3">
              <PageBadge icon="key" text="Recuperacion" />
              <Text fontSize={22} fontWeight="700" color="#1F2937" textAlign="center" marginTop="$2">
                {getStepTitle()}
              </Text>
              {getStepSubtitle() && (
                <Text fontSize={14} color="#6B7280" textAlign="center" marginTop="$1">
                  {getStepSubtitle()}
                </Text>
              )}
            </YStack>
            {renderCurrentStep()}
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
  successAlert: {
    backgroundColor: '#ECFDF5',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  successIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIconLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  infoBox: {
    backgroundColor: 'rgba(232, 245, 240, 0.6)',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(43, 139, 123, 0.1)',
  },
  infoIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#e8f5f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  resendLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingBottom: 16,
  },
});
