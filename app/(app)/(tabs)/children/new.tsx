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
  Image,
  StatusBar,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import type { Gender } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  boyBlue: '#E0F2FE',
  boyBlueDark: '#0284C7',
  girlPink: '#FCE7F3',
  girlPinkDark: '#DB2777',
};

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

// Gender Card Component
interface GenderCardProps {
  type: 'male' | 'female';
  selected: boolean;
  onPress: () => void;
  disabled: boolean;
  index: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const GenderCard = memo(function GenderCard({ type, selected, onPress, disabled, index }: GenderCardProps) {
  const isMale = type === 'male';

  return (
    <AnimatedPressable
      style={[
        styles.genderCard,
        isMale ? styles.genderBoy : styles.genderGirl,
        selected && styles.genderSelected,
        selected && (isMale ? styles.genderBoySelected : styles.genderGirlSelected),
      ]}
      onPress={onPress}
      disabled={disabled}
      entering={FadeInDown.delay(300 + index * 100).duration(400).springify()}
      layout={Layout.springify()}
    >
      <View style={[
        styles.avatarCircle,
        { backgroundColor: isMale ? COLORS.boyBlueDark : COLORS.girlPinkDark }
      ]}>
        <Ionicons 
          name={isMale ? "male" : "female"} 
          size={28} 
          color={COLORS.white} 
        />
      </View>
      <Text style={styles.genderLabel}>{isMale ? 'Niño' : 'Niña'}</Text>
    </AnimatedPressable>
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
  const [webDateText, setWebDateText] = useState('');

  const { token } = useAuthStore();
  const media = useMedia();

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
      const response = await fetch(`${API_BASE_URL}/api/v1/children`, {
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
    } catch (_err) {
      setError({ message: 'No se pudo conectar con el servidor', field: 'general' });
    } finally {
      setIsLoading(false);
    }
  }, [validateForm, token, name, birthDate, gender]);

  const clearFieldError = useCallback((field: FieldName) => {
    if (error?.field === field) setError(null);
  }, [error?.field]);

  // Handle date picker for Android
  const handleDateChangeAndroid = useCallback((event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      setBirthDate(selectedDate);
      clearFieldError('birthDate');
    }
  }, [clearFieldError]);

  // Handle date picker for iOS
  const handleDateChangeIOS = useCallback((event: DateTimePickerEvent, selectedDate?: Date) => {
    if (selectedDate) {
      setTempDate(selectedDate);
    }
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

  // Handle web date input
  const handleWebDateChange = useCallback((text: string) => {
    setWebDateText(text);
    // Try to parse as YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRegex.test(text)) {
      const parsed = new Date(text + 'T12:00:00');
      if (!isNaN(parsed.getTime()) && parsed >= minDate && parsed <= maxDate) {
        setBirthDate(parsed);
        clearFieldError('birthDate');
      }
    }
  }, [minDate, maxDate, clearFieldError]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  // iOS Date Picker Modal
  const renderIOSDatePicker = () => (
    <Modal
      visible={showDatePicker}
      transparent
      animationType="slide"
    >
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={cancelIOSDate} />
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Pressable onPress={cancelIOSDate} style={styles.modalButtonLeft}>
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </Pressable>
            <Text style={styles.modalTitle}>Fecha de Nacimiento</Text>
            <Pressable onPress={confirmIOSDate} style={styles.modalButtonRight}>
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

  // Form Content Component
  const renderFormContent = () => (
    <>
      <Animated.View entering={FadeIn.duration(400)}>
        <Text style={styles.title}>Ingresa los datos</Text>
        <Text style={styles.subtitle}>de tu niño/a</Text>
      </Animated.View>

      {error?.field === 'general' && (
        <Animated.View style={styles.errorBanner} entering={FadeIn.duration(300)}>
          <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
          <Text style={styles.errorBannerText}>{error.message}</Text>
        </Animated.View>
      )}

      {/* Name Input */}
      <Animated.View
        entering={FadeInDown.delay(100).duration(400).springify()}
        style={[styles.inputContainer, error?.field === 'name' && styles.inputError]}
      >
        <Ionicons name="person-outline" size={22} color={COLORS.textMuted} style={styles.inputIcon} />
        <TextInput
          placeholder="Nombre Completo"
          placeholderTextColor={COLORS.textMuted}
          value={name}
          onChangeText={(text) => {
            setName(text);
            clearFieldError('name');
          }}
          style={styles.textInput}
          editable={!isLoading}
          autoCapitalize="words"
          autoCorrect={false}
        />
      </Animated.View>
      {error?.field === 'name' && <Text style={styles.fieldError}>{error.message}</Text>}

      {/* Date Input */}
      {Platform.OS === 'web' ? (
        <Animated.View
          entering={FadeInDown.delay(200).duration(400).springify()}
          style={[styles.inputContainer, error?.field === 'birthDate' && styles.inputError]}
        >
          <Ionicons name="calendar-outline" size={22} color={COLORS.textMuted} style={styles.inputIcon} />
          <TextInput
            placeholder="Fecha de Nacimiento (AAAA-MM-DD)"
            placeholderTextColor={COLORS.textMuted}
            value={webDateText || (birthDate ? formatDateForApi(birthDate) : '')}
            onChangeText={handleWebDateChange}
            style={styles.textInput}
            editable={!isLoading}
            keyboardType="default"
          />
        </Animated.View>
      ) : (
        <AnimatedPressable
          entering={FadeInDown.delay(200).duration(400).springify()}
          style={[styles.inputContainer, error?.field === 'birthDate' && styles.inputError]}
          onPress={openDatePicker}
        >
          <Ionicons name="calendar-outline" size={22} color={COLORS.textMuted} style={styles.inputIcon} />
          <Text style={[styles.inputText, !birthDate && styles.placeholder]}>
            {birthDate ? formatDateForDisplay(birthDate) : 'Fecha de Nacimiento'}
          </Text>
        </AnimatedPressable>
      )}
      {error?.field === 'birthDate' && <Text style={styles.fieldError}>{error.message}</Text>}
      
      {Platform.OS === 'web' && (
        <Text style={styles.dateHint}>El niño debe tener entre 2 y 18 años</Text>
      )}

      {/* Gender Selection */}
      <View style={styles.genderContainer}>
        <GenderCard
          type="male"
          selected={gender === 'male'}
          onPress={() => {
            setGender('male');
            clearFieldError('gender');
          }}
          disabled={isLoading}
          index={0}
        />
        <GenderCard
          type="female"
          selected={gender === 'female'}
          onPress={() => {
            setGender('female');
            clearFieldError('gender');
          }}
          disabled={isLoading}
          index={1}
        />
      </View>
      {error?.field === 'gender' && (
        <Text style={[styles.fieldError, styles.fieldErrorCenter]}>{error.message}</Text>
      )}

      {/* Submit Button */}
      <Animated.View entering={FadeInDown.delay(500).duration(400).springify()}>
        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            pressed && styles.submitButtonPressed,
            isLoading && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <Spinner size="small" color={COLORS.white} />
          ) : (
            <Text style={styles.submitButtonText}>GUARDAR DATOS</Text>
          )}
        </Pressable>
      </Animated.View>

      {/* Info Note */}
      <Animated.View style={styles.infoNote} entering={FadeIn.delay(600).duration(400)}>
        <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
        <Text style={styles.infoText}>
          Estos datos nos ayudan a cuidar el crecimiento de tu hijo/a
        </Text>
      </Animated.View>
    </>
  );

  // Web Layout - Centered card approach (matching US-001/US-002 pattern)
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
            {/* Back Button */}
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
              <Text style={styles.webBackText}>Mis Niños</Text>
            </Pressable>

            {/* Title */}
            <Animated.View entering={FadeInDown.delay(100).duration(400)}>
              <Text style={styles.webTitle}>Registrar nuevo niño</Text>
              <Text style={styles.webSubtitle}>
                Completa la información para agregar a tu hijo/a
              </Text>
            </Animated.View>

            {error?.field === 'general' && (
              <View style={styles.webErrorBanner}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.webErrorText}>{error.message}</Text>
              </View>
            )}

            {/* Name Input */}
            <Animated.View entering={FadeInDown.delay(200).duration(400).springify()}>
              <Text style={styles.webLabel}>Nombre completo</Text>
              <TextInput
                placeholder="Ingresa el nombre completo"
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  clearFieldError('name');
                }}
                style={[styles.webTextInput, error?.field === 'name' && styles.webInputError]}
                editable={!isLoading}
              />
              {error?.field === 'name' && <Text style={styles.webFieldError}>{error.message}</Text>}
            </Animated.View>

            {/* Date Input */}
            <Animated.View entering={FadeInDown.delay(300).duration(400).springify()}>
              <Text style={styles.webLabel}>Fecha de nacimiento</Text>
              <TextInput
                placeholder="AAAA-MM-DD"
                placeholderTextColor={COLORS.textMuted}
                value={webDateText || (birthDate ? formatDateForApi(birthDate) : '')}
                onChangeText={handleWebDateChange}
                style={[styles.webTextInput, error?.field === 'birthDate' && styles.webInputError]}
                editable={!isLoading}
              />
              {error?.field === 'birthDate' && <Text style={styles.webFieldError}>{error.message}</Text>}
              <Text style={styles.webHint}>Edad permitida: 2 a 18 años</Text>
            </Animated.View>

            {/* Gender Selection */}
            <Animated.View entering={FadeInDown.delay(400).duration(400).springify()}>
              <Text style={styles.webLabel}>Género</Text>
              <View style={styles.webGenderContainer}>
                <Pressable
                  style={[
                    styles.webGenderOption,
                    gender === 'male' && styles.webGenderSelected,
                  ]}
                  onPress={() => {
                    setGender('male');
                    clearFieldError('gender');
                  }}
                  disabled={isLoading}
                >
                  <View style={[
                    styles.webGenderIcon,
                    { backgroundColor: gender === 'male' ? COLORS.boyBlueDark : COLORS.textMuted }
                  ]}>
                    <Ionicons name="male" size={20} color={COLORS.white} />
                  </View>
                  <Text style={[
                    styles.webGenderText,
                    gender === 'male' && styles.webGenderTextSelected
                  ]}>
                    Niño
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.webGenderOption,
                    gender === 'female' && styles.webGenderSelectedFemale,
                  ]}
                  onPress={() => {
                    setGender('female');
                    clearFieldError('gender');
                  }}
                  disabled={isLoading}
                >
                  <View style={[
                    styles.webGenderIcon,
                    { backgroundColor: gender === 'female' ? COLORS.girlPinkDark : COLORS.textMuted }
                  ]}>
                    <Ionicons name="female" size={20} color={COLORS.white} />
                  </View>
                  <Text style={[
                    styles.webGenderText,
                    gender === 'female' && styles.webGenderTextSelectedFemale
                  ]}>
                    Niña
                  </Text>
                </Pressable>
              </View>
              {error?.field === 'gender' && <Text style={styles.webFieldError}>{error.message}</Text>}
            </Animated.View>

            {/* Buttons */}
            <Animated.View style={styles.webButtonsContainer} entering={FadeInDown.delay(500).duration(400).springify()}>
              <Pressable
                style={({ pressed }) => [styles.webCancelButton, pressed && styles.webCancelButtonPressed]}
                onPress={handleGoBack}
              >
                <Text style={styles.webCancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.webSubmitButton,
                  pressed && styles.webSubmitButtonPressed,
                  isLoading && styles.submitButtonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Spinner size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.webSubmitButtonText}>Guardar</Text>
                )}
              </Pressable>
            </Animated.View>

            {/* Privacy Note */}
            <Animated.View style={styles.webInfoNote} entering={FadeIn.delay(600).duration(400)}>
              <Ionicons name="information-circle" size={18} color={COLORS.primary} />
              <Text style={styles.webInfoText}>
                Los datos son confidenciales y se usan únicamente para el seguimiento nutricional.
              </Text>
            </Animated.View>
          </Animated.View>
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
      <StatusBar barStyle="light-content" />
      
      {/* iOS Date Picker Modal */}
      {Platform.OS === 'ios' && renderIOSDatePicker()}
      
      {/* Android Date Picker */}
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
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleGoBack}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {renderFormContent()}
        </View>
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
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: Platform.OS === 'ios' ? 60 : 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 70,
  },
  formCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: -24,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 28,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 14,
  },
  fieldError: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: -8,
    marginBottom: 12,
    marginLeft: 4,
  },
  fieldErrorCenter: {
    textAlign: 'center',
    marginLeft: 0,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  inputIcon: {
    marginRight: 14,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    padding: 0,
    margin: 0,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  placeholder: {
    color: COLORS.textMuted,
  },
  dateHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: -8,
    marginBottom: 16,
    marginLeft: 4,
  },
  genderContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  genderCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    maxWidth: 140,
  },
  genderBoy: {
    backgroundColor: COLORS.boyBlue,
  },
  genderGirl: {
    backgroundColor: COLORS.girlPink,
  },
  genderSelected: {
    borderWidth: 3,
  },
  genderBoySelected: {
    borderColor: COLORS.boyBlueDark,
  },
  genderGirlSelected: {
    borderColor: COLORS.girlPinkDark,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  genderLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    flex: 1,
  },
  // Modal styles for iOS
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.2)',
    height: 44,
    paddingHorizontal: 8,
  },
  modalButtonLeft: {
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  modalButtonRight: {
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  modalTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalCancelText: {
    fontSize: 17,
    color: '#007AFF',
  },
  modalConfirmText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#007AFF',
  },
  iosDatePicker: {
    height: 216,
    backgroundColor: COLORS.white,
  },
  datePickerContainer: {
    backgroundColor: COLORS.white,
  },
  // Web Styles - Centered card approach (matching US-001/US-002 pattern)
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    minHeight: '100%',
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 40,
    width: '100%',
    maxWidth: 520,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 24,
    alignSelf: 'flex-start',
  },
  webBackText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  webTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 32,
    lineHeight: 22,
  },
  webErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
    gap: 8,
  },
  webErrorText: {
    fontSize: 14,
    color: COLORS.danger,
    flex: 1,
  },
  webLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webTextInput: {
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
  },
  webInputError: {
    borderColor: COLORS.danger,
  },
  webFieldError: {
    fontSize: 13,
    color: COLORS.danger,
    marginTop: -16,
    marginBottom: 16,
  },
  webHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: -16,
    marginBottom: 24,
  },
  webGenderContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  webGenderOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 12,
  },
  webGenderSelected: {
    borderColor: COLORS.boyBlueDark,
    backgroundColor: COLORS.boyBlue,
  },
  webGenderSelectedFemale: {
    borderColor: COLORS.girlPinkDark,
    backgroundColor: COLORS.girlPink,
  },
  webGenderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webGenderText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  webGenderTextSelected: {
    color: COLORS.boyBlueDark,
  },
  webGenderTextSelectedFemale: {
    color: COLORS.girlPinkDark,
  },
  webButtonsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  webCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  webCancelButtonPressed: {
    backgroundColor: COLORS.primaryLight,
  },
  webCancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webSubmitButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center',
  },
  webSubmitButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webSubmitButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  webInfoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  webInfoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
});
