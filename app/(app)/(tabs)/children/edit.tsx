import { useState, useMemo, memo, useCallback, useEffect } from 'react';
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
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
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
import type { Gender, Child } from '@/types';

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

function parseDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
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

export default function EditChildScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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

  // Fetch existing child data
  useEffect(() => {
    const fetchChild = async () => {
      if (!id || !token) return;

      try {
        const response = await appFetch(`${API_BASE_URL}/api/v1/children/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const childData: Child = await response.json();
          setName(childData.name);
          setBirthDate(parseDateString(childData.birth_date));
          setGender(childData.gender);
        } else {
          setError({ message: 'No se pudo cargar los datos del registro', field: 'general' });
        }
      } catch {
        setError({ message: 'Error de conexión', field: 'general' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchChild();
  }, [id, token]);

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

    setIsSaving(true);
    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/children/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          birth_date: formatDateForApi(birthDate!),
          gender,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError({ message: 'Tu sesión ha expirado', field: 'general' });
          return;
        }
        setError({ message: 'Error al guardar. Intenta de nuevo.', field: 'general' });
        return;
      }

      router.back();
    } catch {
      setError({ message: 'No se pudo conectar con el servidor', field: 'general' });
    } finally {
      setIsSaving(false);
    }
  }, [validateForm, token, name, birthDate, gender, id]);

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
    if (!isSaving) {
      setTempDate(birthDate || defaultDate);
      setShowDatePicker(true);
    }
  }, [isSaving, birthDate, defaultDate]);

  const isWebPlatform = Platform.OS === 'web';

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando datos...</Text>
      </View>
    );
  }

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

  // Form content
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
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Nombre completo</Text>
        <View style={[
          styles.inputContainer,
          error?.field === 'name' && styles.inputContainerError,
          isWebPlatform && { boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)' },
        ]}>
          <Ionicons name="person-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
          <TextInput
            placeholder="Ingresa el nombre completo..."
            placeholderTextColor={COLORS.textMuted}
            value={name}
            onChangeText={(text) => {
              setName(text);
              clearFieldError('name');
            }}
            style={styles.textInput}
            editable={!isSaving}
            autoCapitalize="words"
            autoCorrect={false}
          />
        </View>
        {error?.field === 'name' && <Text style={styles.inputError}>{error.message}</Text>}
      </View>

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
            disabled={isSaving}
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
            disabled={isSaving}
          />
          <GenderOption
            type="female"
            selected={gender === 'female'}
            onPress={() => {
              setGender('female');
              clearFieldError('gender');
            }}
            disabled={isSaving}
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
          label="Guardar cambios"
          onPress={handleSubmit}
          loading={isSaving}
          disabled={isSaving}
          style={{ flex: 1 }}
        />
      </View>

      {/* Info Note */}
      <InfoTip 
        text="Los cambios se guardarán inmediatamente después de confirmar."
        style={{ marginTop: SPACING.xxl }}
      />
    </>
  );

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
              <Text style={styles.webTitle}>Editar {terminology.singular}</Text>
              <Text style={styles.webSubtitle}>
                Modifica la información de {name || terminology.singular}
              </Text>
            </View>
          </Animated.View>

          {/* Content Grid */}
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
                <View style={styles.webInfoIconWrap}>
                  <Ionicons name="information-circle" size={24} color={COLORS.primary} />
                </View>
                <Text style={styles.webInfoTitle}>Datos personales</Text>
                <Text style={styles.webInfoText}>
                  Los datos del niño se utilizan para personalizar las evaluaciones y el seguimiento nutricional.
                </Text>
              </View>

              <View style={[
                styles.webInfoCard,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}>
                <View style={[styles.webInfoIconWrap, { backgroundColor: COLORS.warningLight }]}>
                  <Ionicons name="calendar" size={24} color={COLORS.warning} />
                </View>
                <Text style={styles.webInfoTitle}>Rango de edad</Text>
                <Text style={styles.webInfoText}>
                  La aplicación está diseñada para niños entre 2 y 18 años de edad.
                </Text>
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
            accessibilityLabel="Volver"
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
            title={`Editar ${terminology.singular}`}
            subtitle={terminology.isParent
              ? 'Modifica la información de tu hijo/a'
              : 'Modifica la información del niño/a'}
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
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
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
  
  // Web Page Header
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

  // Web Form Container
  webFormContainer: {
    flexDirection: 'row',
    gap: 32,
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
    gap: SPACING.xl,
  },
  webInfoCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webInfoIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  webInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  webInfoText: {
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
    } : {}),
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
    ...(Platform.OS === 'web' ? { backdropFilter: 'blur(8px)' } : {}),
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
