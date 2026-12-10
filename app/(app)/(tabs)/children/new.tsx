import { useState, useMemo, memo, useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  View,
  Text,
  TextInput,
  StyleSheet,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { appFetch } from '@services/mockBackend';
import { getChildTerminology } from '@utils/childTerminology';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  BackButton,
  PageTitle,
  ActionButton,
  InfoTip,
  WebDatePicker,
} from '@components/children';
import type { Gender } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

type FieldName = 'name' | 'birthDate' | 'gender' | 'general';

interface FormError {
  message: string;
  field?: FieldName;
}

function getMaxBirthDate(): Date {
  const today = new Date();
  return new Date(today.getFullYear() - 2, today.getMonth(), today.getDate());
}

function getMinBirthDate(): Date {
  const today = new Date();
  return new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
}

function formatDateForApi(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateForDisplay(date: Date): string {
  const day = date.getDate();
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `${day} de ${month} de ${year}`;
}

// Gender Option Component with neumorphic pressed effect
interface GenderOptionProps {
  type: 'male' | 'female';
  selected: boolean;
  onPress: () => void;
  disabled: boolean;
}

const GenderOption = memo(function GenderOption({ 
  type, 
  selected, 
  onPress, 
  disabled 
}: GenderOptionProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const isMale = type === 'male';
  const color = isMale ? COLORS.male : COLORS.female;
  const bgColor = isMale ? COLORS.maleLight : COLORS.femaleLight;
  
  const isWebPlatform = Platform.OS === 'web';

  const getWebShadow = () => {
    if (selected) return WEB_NEUMORPHISM.inset;
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.raisedSoft;
    return WEB_NEUMORPHISM.raisedSoft;
  };

  return (
    <Pressable
      style={[
        styles.genderOption,
        { backgroundColor: selected ? bgColor : COLORS.neumorphBg },
        selected && { borderColor: color },
        !selected && !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && !selected && NEUMORPHISM.pressed,
        isHovered && !selected && styles.genderOptionHover,
        isWebPlatform && getWebShadow(),
      ]}
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={isMale ? 'Niño' : 'Niña'}
    >
      <View style={[styles.genderIcon, { backgroundColor: selected ? color : COLORS.gray400 }]}>
        <Ionicons name={isMale ? 'male' : 'female'} size={20} color={COLORS.white} />
      </View>
      <Text style={[
        styles.genderText,
        selected && { color: isMale ? COLORS.maleDark : COLORS.femaleDark }
      ]}>
        {isMale ? 'Niño' : 'Niña'}
      </Text>
    </Pressable>
  );
});

// Neumorphic Form Input Component
interface FormInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

const FormInput = memo(function FormInput({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  disabled,
  icon,
}: FormInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const isWebPlatform = Platform.OS === 'web';
  
  const getWebShadow = () => {
    if (isFocused) {
      return { boxShadow: `inset 3px 3px 6px rgba(0,0,0,0.08), inset -3px -3px 6px rgba(255,255,255,0.9), 0 0 0 3px ${COLORS.primaryLight}` };
    }
    return { boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)' };
  };
  
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View 
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          error && styles.inputContainerError,
          isWebPlatform && getWebShadow(),
        ]}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
      >
        {icon && (
          <Ionicons 
            name={icon} 
            size={20} 
            color={isFocused ? COLORS.primary : COLORS.gray400} 
            style={styles.inputIcon}
          />
        )}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={styles.textInput}
          editable={!disabled}
          autoCapitalize="words"
          autoCorrect={false}
        />
      </View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
});

export default function NewChildScreen() {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { token, user } = useAuthStore();
  const media = useMedia();
  const terminology = getChildTerminology(user?.role);

  const maxDate = useMemo(() => getMaxBirthDate(), []);
  const minDate = useMemo(() => getMinBirthDate(), []);
  const defaultDate = useMemo(() => {
    const today = new Date();
    return new Date(today.getFullYear() - 5, today.getMonth(), today.getDate());
  }, []);

  const validateForm = useCallback((): boolean => {
    if (!name.trim()) {
      setError({ message: 'El nombre es requerido', field: 'name' });
      return false;
    }
    if (!birthDate) {
      setError({ message: 'La fecha de nacimiento es requerida', field: 'birthDate' });
      return false;
    }
    if (!gender) {
      setError({ message: 'Selecciona el género', field: 'gender' });
      return false;
    }
    return true;
  }, [name, birthDate, gender]);

  const handleSubmit = useCallback(async () => {
    setError(null);
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/children`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          birth_date: formatDateForApi(birthDate!),
          gender,
          consent_given: true,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError({ message: 'Tu sesión ha expirado', field: 'general' });
          return;
        }
        setError({ message: 'Error al registrar. Intenta de nuevo.', field: 'general' });
        return;
      }

      router.back();
    } catch {
      setError({ message: 'No se pudo conectar con el servidor', field: 'general' });
    } finally {
      setIsLoading(false);
    }
  }, [validateForm, token, name, birthDate, gender]);

  const clearFieldError = useCallback((field: FieldName) => {
    if (error?.field === field) setError(null);
  }, [error?.field]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  // Date picker handlers
  const handleDateChangeAndroid = useCallback((event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setBirthDate(selectedDate);
      clearFieldError('birthDate');
    }
  }, [clearFieldError]);

  const handleDateChangeIOS = useCallback((_: DateTimePickerEvent, selectedDate?: Date) => {
    if (selectedDate) setTempDate(selectedDate);
  }, []);

  const confirmIOSDate = useCallback(() => {
    if (tempDate) {
      setBirthDate(tempDate);
      clearFieldError('birthDate');
    }
    setShowDatePicker(false);
    setTempDate(null);
  }, [tempDate, clearFieldError]);

  const cancelIOSDate = useCallback(() => {
    setShowDatePicker(false);
    setTempDate(null);
  }, []);

  const openDatePicker = useCallback(() => {
    if (!isLoading) {
      setTempDate(birthDate || defaultDate);
      setShowDatePicker(true);
    }
  }, [isLoading, birthDate, defaultDate]);

  // iOS Date Picker Modal with neumorphic styling
  const renderIOSDatePicker = () => (
    <Modal visible={showDatePicker} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={cancelIOSDate} />
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Pressable onPress={cancelIOSDate} style={styles.modalButton}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </Pressable>
            <Text style={styles.modalTitle}>Fecha de Nacimiento</Text>
            <Pressable onPress={confirmIOSDate} style={styles.modalButton}>
              <Text style={styles.modalConfirmText}>Confirmar</Text>
            </Pressable>
          </View>
          <DateTimePicker
            value={tempDate || defaultDate}
            mode="date"
            display="spinner"
            onChange={handleDateChangeIOS}
            maximumDate={maxDate}
            minimumDate={minDate}
            locale="es-ES"
            themeVariant="light"
          />
        </View>
      </View>
    </Modal>
  );

  // Form content (shared between web and mobile)
  const renderFormContent = () => (
    <>
      {/* Error Banner */}
      {error?.field === 'general' && (
        <Animated.View style={styles.errorBanner} entering={FadeIn.duration(300)}>
          <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
          <Text style={styles.errorBannerText}>{error.message}</Text>
        </Animated.View>
      )}

      {/* Name Input */}
      <FormInput
        label="Nombre completo"
        placeholder="Ingresa el nombre completo..."
        value={name}
        onChangeText={(text) => {
          setName(text);
          clearFieldError('name');
        }}
        error={error?.field === 'name' ? error.message : undefined}
        disabled={isLoading}
        icon="person-outline"
      />

      {/* Date Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Fecha de nacimiento</Text>
        {Platform.OS === 'web' ? (
          <WebDatePicker
            value={birthDate}
            onChange={(date) => {
              setBirthDate(date);
              clearFieldError('birthDate');
            }}
            minDate={minDate}
            maxDate={maxDate}
            error={error?.field === 'birthDate'}
            disabled={isLoading}
          />
        ) : (
          <Pressable
            style={[
              styles.inputContainer,
              error?.field === 'birthDate' && styles.inputContainerError,
            ]}
            onPress={openDatePicker}
          >
            <Ionicons name="calendar-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
            <Text style={[styles.inputText, !birthDate && styles.inputPlaceholder]}>
              {birthDate ? formatDateForDisplay(birthDate) : 'Seleccionar fecha...'}
            </Text>
          </Pressable>
        )}
        {error?.field === 'birthDate' && <Text style={styles.inputError}>{error.message}</Text>}
        <Text style={styles.inputHint}>Edad permitida: 2 a 18 años</Text>
      </View>

      {/* Gender Selection */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Género</Text>
        <View style={styles.genderContainer}>
          <GenderOption
            type="male"
            selected={gender === 'male'}
            onPress={() => {
              setGender('male');
              clearFieldError('gender');
            }}
            disabled={isLoading}
          />
          <GenderOption
            type="female"
            selected={gender === 'female'}
            onPress={() => {
              setGender('female');
              clearFieldError('gender');
            }}
            disabled={isLoading}
          />
        </View>
        {error?.field === 'gender' && (
          <Text style={[styles.inputError, { textAlign: 'center' }]}>{error.message}</Text>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        <ActionButton
          label="Cancelar"
          onPress={handleGoBack}
          variant="outline"
          style={{ flex: 1 }}
        />
        <ActionButton
          label="Guardar"
          onPress={handleSubmit}
          loading={isLoading}
          disabled={isLoading}
          style={{ flex: 1 }}
        />
      </View>

      {/* Info Note */}
      <InfoTip 
        text="Los datos son confidenciales y se usan únicamente para el seguimiento nutricional."
        style={{ marginTop: SPACING.xxl }}
      />
    </>
  );

  const isWebPlatform = Platform.OS === 'web';

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <BackButton label={terminology.listTitle} onPress={handleGoBack} />
              <Text style={styles.webTitle}>Registrar nuevo {terminology.singular}</Text>
              <Text style={styles.webSubtitle}>
                {terminology.isParent
                  ? 'Completa la información para agregar a tu hijo/a al sistema'
                  : 'Completa la información para registrar un niño/a en el sistema'}
              </Text>
            </View>
          </Animated.View>

          {/* Form Container */}
          <View style={styles.webFormContainer}>
            {/* Main Form */}
            <View style={[
              styles.webFormCard,
              NEUMORPHISM.raised,
              isWebPlatform && WEB_NEUMORPHISM.card,
            ]}>
              {renderFormContent()}
            </View>

            {/* Side Panel */}
            <View style={styles.webSidePanel}>
              <View style={[
                styles.webInfoCard,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}>
                <Text style={styles.webInfoTitle}>Información importante</Text>
                
                <View style={styles.webInfoItem}>
                  <View style={styles.webInfoIcon}>
                    <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webInfoText}>
                    Los datos son confidenciales y están protegidos bajo estrictas políticas de privacidad.
                  </Text>
                </View>
                
                <View style={styles.webInfoItem}>
                  <View style={styles.webInfoIcon}>
                    <Ionicons name="calendar" size={16} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webInfoText}>
                    La edad permitida para evaluaciones es de 2 a 18 años.
                  </Text>
                </View>
                
                <View style={styles.webInfoItem}>
                  <View style={styles.webInfoIcon}>
                    <Ionicons name="analytics" size={16} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webInfoText}>
                    Una vez registrado, podrás realizar evaluaciones de anemia preventivas.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {Platform.OS === 'ios' && renderIOSDatePicker()}
      {Platform.OS === 'android' && showDatePicker && (
        <DateTimePicker
          value={birthDate || defaultDate}
          mode="date"
          display="default"
          onChange={handleDateChangeAndroid}
          maximumDate={maxDate}
          minimumDate={minDate}
        />
      )}

      <ScrollView
        contentContainerStyle={styles.mobileScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.mobileHeader}>
          <Pressable 
            style={styles.mobileBackButton} 
            onPress={handleGoBack}
            accessibilityRole="button"
            accessibilityLabel={`Volver a ${terminology.listTitle}`}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
        </View>

        {/* Form Card */}
        <Animated.View 
          style={[
            styles.mobileCard,
            NEUMORPHISM.raised,
            isWebPlatform && WEB_NEUMORPHISM.card,
          ]} 
          entering={FadeInDown.duration(400)}
        >
          <PageTitle 
            title={`Registrar nuevo ${terminology.singular}`}
            subtitle={terminology.isParent
              ? 'Completa la información de tu hijo/a'
              : 'Completa la información del niño/a'}
          />
          {renderFormContent()}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  // Container
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },

  // Mobile Layout
  mobileScrollContent: {
    flexGrow: 1,
  },
  mobileHeader: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 60,
    paddingHorizontal: SPACING.xl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  mobileBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileCard: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: SPACING.lg,
    marginTop: -32,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    marginBottom: SPACING.xxxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },

  // Web Layout
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
  },
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  webTitleSection: {
    flex: 1,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  webFormContainer: {
    flexDirection: 'row',
    gap: 40,
  },
  webFormCard: {
    flex: 2,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webSidePanel: {
    flex: 1,
    maxWidth: 360,
  },
  webInfoCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  webInfoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  webInfoIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webInfoText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },

  // Error Banner
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  errorBannerText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 14,
  },

  // Input Group with neumorphic inset style
  inputGroup: {
    marginBottom: SPACING.xl,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: RADIUS.input,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
      boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)',
    } : {}),
  },
  inputContainerFocused: {
    borderColor: COLORS.primary,
  },
  inputContainerError: {
    borderColor: COLORS.danger,
  },
  inputIcon: {
    marginRight: SPACING.md,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    padding: 0,
    margin: 0,
    ...(Platform.OS === 'web' ? {
      outline: 'none',
      border: 'none',
      background: 'transparent',
    } : {}),
  },
  inputText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputPlaceholder: {
    color: COLORS.textMuted,
  },
  inputError: {
    fontSize: 13,
    color: COLORS.danger,
    marginTop: SPACING.xs,
  },
  inputHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },

  // Gender Selection with neumorphism
  genderContainer: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  genderOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    gap: SPACING.md,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  genderOptionHover: {
    borderColor: COLORS.gray400,
  },
  genderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Buttons
  buttonsContainer: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginTop: SPACING.sm,
  },

  // Modal (iOS Date Picker) with neumorphic styling
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: COLORS.neumorphBg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.gray300,
    height: 52,
    paddingHorizontal: SPACING.lg,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: SPACING.sm,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalCancelText: {
    fontSize: 17,
    color: COLORS.textSecondary,
  },
  modalConfirmText: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
