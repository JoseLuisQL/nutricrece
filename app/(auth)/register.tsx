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

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

// Validation utilities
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
      return 'El correo electrónico es requerido';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) {
      return 'Ingresa un correo electrónico válido';
    }
    return null;
  },
  password: (value: string): string | null => {
    if (!value) {
      return 'La contraseña es requerida';
    }
    if (value.length < 8) {
      return 'Mínimo 8 caracteres';
    }
    return null;
  },
};

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  terms?: string;
  general?: string;
}

// Memoized Input Component
interface RegisterInputProps {
  placeholder: string;
  iconName: 'user' | 'mail' | 'lock';
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  autoComplete?: 'name' | 'email' | 'password' | 'new-password';
  error?: string;
  onChangeText: (text: string) => void;
  defaultValue?: string;
  editable?: boolean;
  inputRef?: React.RefObject<RNTextInput | null>;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go';
}

const RegisterInput = memo(function RegisterInput({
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
}: RegisterInputProps) {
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

// Memoized Checkbox Component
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
          checked && styles.checkboxChecked,
          error && styles.checkboxError,
        ]}>
          {checked && <Feather name="check" size={14} color="white" />}
        </View>
        <Text style={styles.checkboxLabel}>
          Acepto los <Text style={styles.linkText}>Términos y Condiciones</Text> y{' '}
          <Text style={styles.linkText}>Política de Privacidad</Text>
        </Text>
      </Pressable>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
});

// Memoized Info Notes Component
const InfoNotes = memo(function InfoNotes() {
  return (
    <YStack gap="$2" marginTop="$3">
      <XStack gap="$2" alignItems="center">
        <Feather name="info" size={16} color="#6B7280" />
        <Text fontSize={12} color="#6B7280" flex={1}>
          <Text fontWeight="600">Aviso:</Text> Esta app es una herramienta preventiva y educativa, no reemplaza un diagnóstico médico.
        </Text>
      </XStack>
      <XStack gap="$2" alignItems="center">
        <Feather name="shield" size={16} color="#6B7280" />
        <Text fontSize={12} color="#6B7280" flex={1}>
          <Text fontWeight="600">Tus datos están seguros.</Text> Nos tomamos muy en serio tu privacidad.
        </Text>
      </XStack>
    </YStack>
  );
});

// Memoized Logo Component
const LogoSection = memo(function LogoSection() {
  return (
    <YStack alignItems="center" marginBottom="$4">
      <Image
        source={require('../../assets/images/logo-nutricrece.png')}
        width={160}
        height={100}
        resizeMode="contain"
      />
      <Text fontSize={18} fontWeight="600" color="#1F2937" marginTop="$2">
        Registro para Padres y Madres
      </Text>
    </YStack>
  );
});

export default function RegisterScreen() {
  const fullNameRef = useRef('');
  const emailRef = useRef('');
  const passwordRef = useRef('');
  const emailInputRef = useRef<RNTextInput>(null);
  const passwordInputRef = useRef<RNTextInput>(null);
  
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const media = useMedia();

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
    const termsError = !termsAccepted ? 'Debes aceptar los términos' : undefined;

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

    // Parse full name into first and last name
    const nameParts = fullNameRef.current.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ');

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailRef.current.trim().toLowerCase(),
          password: passwordRef.current,
          first_name: firstName,
          last_name: lastName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setErrors({ email: 'Este correo ya está registrado' });
        } else if (response.status === 422) {
          setErrors({ general: 'Verifica los datos ingresados' });
        } else if (response.status >= 500) {
          setErrors({ general: 'Error del servidor. Intenta más tarde.' });
        } else {
          setErrors({ general: data.detail || 'Error al crear la cuenta' });
        }
        return;
      }

      router.replace('/(auth)/login');
    } catch (_err) {
      setErrors({
        general: 'No se pudo conectar. Verifica tu conexión a internet.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [validateForm]);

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
        <RegisterInput
          placeholder="Nombre Completo"
          iconName="user"
          autoCapitalize="words"
          autoComplete="name"
          error={errors.fullName}
          onChangeText={handleFullNameChange}
          editable={!isLoading}
          onSubmitEditing={focusEmail}
          returnKeyType="next"
        />

        <RegisterInput
          placeholder="Correo Electrónico o Teléfono"
          iconName="mail"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
          onChangeText={handleEmailChange}
          editable={!isLoading}
          inputRef={emailInputRef}
          onSubmitEditing={focusPassword}
          returnKeyType="next"
        />

        <RegisterInput
          placeholder="Crear Contraseña"
          iconName="lock"
          secureTextEntry
          autoComplete="new-password"
          error={errors.password}
          onChangeText={handlePasswordChange}
          editable={!isLoading}
          inputRef={passwordInputRef}
          onSubmitEditing={handleRegister}
          returnKeyType="go"
        />
      </YStack>

      <Pressable 
        onPress={handleRegister} 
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
              Creando cuenta...
            </Text>
          </XStack>
        ) : (
          <Text color="white" fontWeight="700" fontSize={16} textTransform="uppercase">
            Registrarme
          </Text>
        )}
      </Pressable>

      <InfoNotes />

      <TermsCheckbox
        checked={termsAccepted}
        onToggle={handleTermsToggle}
        error={errors.terms}
        disabled={isLoading}
      />

      <XStack justifyContent="center" marginTop="$3" gap="$1">
        <Text color="#6B7280" fontSize={14}>
          ¿Ya tienes una cuenta?
        </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <Text color="#2B8B7B" fontSize={14} fontWeight="600">
              Inicia Sesión
            </Text>
          </Pressable>
        </Link>
      </XStack>
    </YStack>
  );

  // Web layout with split view
  if (isWeb && media.gtMd) {
    return (
      <XStack flex={1} backgroundColor="#E8F5F0">
        <YStack
          flex={1}
          backgroundColor="#E8F5F0"
          alignItems="center"
          justifyContent="center"
          padding="$6"
        >
          <Image
            source={require('../../assets/images/login-illustration.png')}
            width="100%"
            height="80%"
            maxWidth={600}
            resizeMode="contain"
          />
        </YStack>

        <YStack
          width="45%"
          minWidth={400}
          maxWidth={500}
          backgroundColor="#D4EDE5"
          justifyContent="center"
          paddingHorizontal="$6"
        >
          <ScrollView 
            contentContainerStyle={styles.webScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {renderForm()}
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
    backgroundColor: '#E8F5F0',
  },
  scrollContent: {
    flexGrow: 1,
  },
  webScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  inputWrapper: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 52,
    paddingHorizontal: 12,
  },
  inputContainerFocused: {
    borderColor: '#2B8B7B',
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: '#EF4444',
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
    color: '#1F2937',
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
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  primaryButton: {
    backgroundColor: '#2B8B7B',
    borderRadius: 25,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButtonPressed: {
    backgroundColor: '#247A6B',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  checkboxWrapper: {
    marginTop: 8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#2B8B7B',
    borderColor: '#2B8B7B',
  },
  checkboxError: {
    borderColor: '#EF4444',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
  },
  linkText: {
    color: '#2B8B7B',
    fontWeight: '600',
  },
});
