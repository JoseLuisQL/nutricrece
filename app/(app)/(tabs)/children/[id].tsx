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
  Image,
  StatusBar,
  Modal,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuthStore } from '@stores/authStore';
import type { Gender, Child } from '@/types';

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
  dangerDark: '#DC2626',
  dangerLight: '#FEE2E2',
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

function parseDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Gender Card Component
interface GenderCardProps {
  type: 'male' | 'female';
  selected: boolean;
  onPress: () => void;
  disabled: boolean;
}

const GenderCard = memo(function GenderCard({ type, selected, onPress, disabled }: GenderCardProps) {
  const isMale = type === 'male';
  
  return (
    <Pressable
      style={[
        styles.genderCard,
        isMale ? styles.genderBoy : styles.genderGirl,
        selected && styles.genderSelected,
        selected && (isMale ? styles.genderBoySelected : styles.genderGirlSelected),
      ]}
      onPress={onPress}
      disabled={disabled}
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
    </Pressable>
  );
});

export default function ChildDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [tempDate, setTempDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [webDateText, setWebDateText] = useState('');

  const { token } = useAuthStore();
  const media = useMedia();

  const maxDate = useMemo(() => getMaxBirthDate(), []);
  const minDate = useMemo(() => getMinBirthDate(), []);
  const defaultDate = useMemo(() => {
    const today = new Date();
    return new Date(today.getFullYear() - 5, today.getMonth(), today.getDate());
  }, []);

  // Fetch child data
  useEffect(() => {
    const fetchChild = async () => {
      if (!id || !token) return;
      
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/children/${id}`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          if (response.status === 404) {
            setError({ message: 'Niño no encontrado', field: 'general' });
            return;
          }
          throw new Error('Error al cargar');
        }

        const data: Child = await response.json();
        setChild(data);
        setName(data.name);
        setBirthDate(parseDateString(data.birth_date));
        setWebDateText(data.birth_date);
        setGender(data.gender as Gender);
      } catch (_err) {
        setError({ message: 'No se pudo cargar la información', field: 'general' });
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

  const handleUpdate = useCallback(async () => {
    setError(null);
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/children/${id}`, {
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
        setError({ message: 'Error al actualizar. Intenta de nuevo.', field: 'general' });
        return;
      }

      router.back();
    } catch (_err) {
      setError({ message: 'No se pudo conectar con el servidor', field: 'general' });
    } finally {
      setIsSaving(false);
    }
  }, [validateForm, token, id, name, birthDate, gender]);

  const handleDelete = useCallback(async () => {
    setShowDeleteModal(false);
    setIsDeleting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/children/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError({ message: 'Tu sesión ha expirado', field: 'general' });
          return;
        }
        setError({ message: 'Error al eliminar. Intenta de nuevo.', field: 'general' });
        return;
      }

      router.back();
    } catch (_err) {
      setError({ message: 'No se pudo conectar con el servidor', field: 'general' });
    } finally {
      setIsDeleting(false);
    }
  }, [token, id]);

  const confirmDelete = useCallback(() => {
    if (Platform.OS === 'web') {
      setShowDeleteModal(true);
    } else {
      Alert.alert(
        'Eliminar niño',
        `¿Estás seguro de que deseas eliminar a ${name}? Esta acción no se puede deshacer.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: handleDelete },
        ]
      );
    }
  }, [name, handleDelete]);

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
  const handleDateChangeIOS = useCallback((_event: DateTimePickerEvent, selectedDate?: Date) => {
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
    if (!isSaving && !isDeleting) {
      setTempDate(birthDate || defaultDate);
      setShowDatePicker(true);
    }
  }, [isSaving, isDeleting, birthDate, defaultDate]);

  // Handle web date input
  const handleWebDateChange = useCallback((text: string) => {
    setWebDateText(text);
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

  const isFormDisabled = isSaving || isDeleting;

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  // Error state (child not found)
  if (!child && error) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        <Text style={styles.errorLoadText}>{error.message}</Text>
        <Pressable style={styles.backButtonError} onPress={handleGoBack}>
          <Text style={styles.backButtonErrorText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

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

  // Delete Confirmation Modal (Web)
  const renderDeleteModal = () => (
    <Modal
      visible={showDeleteModal}
      transparent
      animationType="fade"
    >
      <View style={styles.deleteModalOverlay}>
        <View style={styles.deleteModalContent}>
          <View style={styles.deleteModalIcon}>
            <Ionicons name="warning" size={32} color={COLORS.danger} />
          </View>
          <Text style={styles.deleteModalTitle}>Eliminar niño</Text>
          <Text style={styles.deleteModalText}>
            ¿Estás seguro de que deseas eliminar a {name}? Esta acción no se puede deshacer.
          </Text>
          <View style={styles.deleteModalButtons}>
            <Pressable 
              style={styles.deleteModalCancelButton} 
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles.deleteModalCancelText}>Cancelar</Text>
            </Pressable>
            <Pressable 
              style={styles.deleteModalConfirmButton} 
              onPress={handleDelete}
            >
              <Text style={styles.deleteModalConfirmText}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Form Content Component
  const renderFormContent = () => (
    <>
      <Text style={styles.title}>Información del</Text>
      <Text style={styles.subtitle}>{gender === 'female' ? 'niña' : 'niño'}</Text>

      {error?.field === 'general' && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
          <Text style={styles.errorBannerText}>{error.message}</Text>
        </View>
      )}

      {/* Name Input */}
      <View style={[styles.inputContainer, error?.field === 'name' && styles.inputError]}>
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
          editable={!isFormDisabled}
          autoCapitalize="words"
          autoCorrect={false}
        />
      </View>
      {error?.field === 'name' && <Text style={styles.fieldError}>{error.message}</Text>}

      {/* Date Input */}
      {Platform.OS === 'web' ? (
        <View style={[styles.inputContainer, error?.field === 'birthDate' && styles.inputError]}>
          <Ionicons name="calendar-outline" size={22} color={COLORS.textMuted} style={styles.inputIcon} />
          <TextInput
            placeholder="Fecha de Nacimiento (AAAA-MM-DD)"
            placeholderTextColor={COLORS.textMuted}
            value={webDateText || (birthDate ? formatDateForApi(birthDate) : '')}
            onChangeText={handleWebDateChange}
            style={styles.textInput}
            editable={!isFormDisabled}
            keyboardType="default"
          />
        </View>
      ) : (
        <Pressable 
          style={[styles.inputContainer, error?.field === 'birthDate' && styles.inputError]} 
          onPress={openDatePicker}
        >
          <Ionicons name="calendar-outline" size={22} color={COLORS.textMuted} style={styles.inputIcon} />
          <Text style={[styles.inputText, !birthDate && styles.placeholder]}>
            {birthDate ? formatDateForDisplay(birthDate) : 'Fecha de Nacimiento'}
          </Text>
        </Pressable>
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
          disabled={isFormDisabled}
        />
        <GenderCard
          type="female"
          selected={gender === 'female'}
          onPress={() => {
            setGender('female');
            clearFieldError('gender');
          }}
          disabled={isFormDisabled}
        />
      </View>
      {error?.field === 'gender' && (
        <Text style={[styles.fieldError, styles.fieldErrorCenter]}>{error.message}</Text>
      )}

      {/* Update Button */}
      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          pressed && styles.submitButtonPressed,
          isFormDisabled && styles.submitButtonDisabled,
        ]}
        onPress={handleUpdate}
        disabled={isFormDisabled}
      >
        {isSaving ? (
          <Spinner size="small" color={COLORS.white} />
        ) : (
          <Text style={styles.submitButtonText}>GUARDAR CAMBIOS</Text>
        )}
      </Pressable>

      {/* Delete Button */}
      <Pressable
        style={({ pressed }) => [
          styles.deleteButton,
          pressed && styles.deleteButtonPressed,
          isFormDisabled && styles.deleteButtonDisabled,
        ]}
        onPress={confirmDelete}
        disabled={isFormDisabled}
      >
        {isDeleting ? (
          <Spinner size="small" color={COLORS.danger} />
        ) : (
          <>
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            <Text style={styles.deleteButtonText}>Eliminar niño</Text>
          </>
        )}
      </Pressable>
    </>
  );

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {renderDeleteModal()}
        
        {/* Left side - Form */}
        <ScrollView 
          style={styles.webFormSection}
          contentContainerStyle={styles.webFormScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webFormWrapper}>
            {/* Back Button */}
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color="#64748B" />
              <Text style={styles.webBackText}>Mis Niños</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.webTitle}>Detalle del niño</Text>
            <Text style={styles.webSubtitle}>
              Edita la información o elimina el registro
            </Text>

            {error?.field === 'general' && (
              <View style={styles.webErrorBanner}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.webErrorText}>{error.message}</Text>
              </View>
            )}

            {/* Name Input */}
            <Text style={styles.webLabel}>Nombre completo</Text>
            <TextInput
              placeholder="Ingresa el nombre completo"
              placeholderTextColor="#9CA3AF"
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearFieldError('name');
              }}
              style={[styles.webTextInput, error?.field === 'name' && styles.webInputError]}
              editable={!isFormDisabled}
            />
            {error?.field === 'name' && <Text style={styles.webFieldError}>{error.message}</Text>}

            {/* Date Input */}
            <Text style={styles.webLabel}>Fecha de nacimiento</Text>
            <TextInput
              placeholder="AAAA-MM-DD"
              placeholderTextColor="#9CA3AF"
              value={webDateText || (birthDate ? formatDateForApi(birthDate) : '')}
              onChangeText={handleWebDateChange}
              style={[styles.webTextInput, error?.field === 'birthDate' && styles.webInputError]}
              editable={!isFormDisabled}
            />
            {error?.field === 'birthDate' && <Text style={styles.webFieldError}>{error.message}</Text>}
            <Text style={styles.webHint}>Edad permitida: 2 a 18 años</Text>

            {/* Gender Selection */}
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
                disabled={isFormDisabled}
              >
                <Ionicons 
                  name="male" 
                  size={18} 
                  color={gender === 'male' ? '#3B82F6' : '#9CA3AF'} 
                />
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
                disabled={isFormDisabled}
              >
                <Ionicons 
                  name="female" 
                  size={18} 
                  color={gender === 'female' ? '#EC4899' : '#9CA3AF'} 
                />
                <Text style={[
                  styles.webGenderText, 
                  gender === 'female' && styles.webGenderTextSelectedFemale
                ]}>
                  Niña
                </Text>
              </Pressable>
            </View>
            {error?.field === 'gender' && <Text style={styles.webFieldError}>{error.message}</Text>}

            {/* Buttons */}
            <View style={styles.webButtonsContainer}>
              <Pressable style={styles.webCancelButton} onPress={handleGoBack}>
                <Text style={styles.webCancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.webSubmitButton,
                  isFormDisabled && styles.submitButtonDisabled,
                ]}
                onPress={handleUpdate}
                disabled={isFormDisabled}
              >
                {isSaving ? (
                  <Spinner size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.webSubmitButtonText}>Guardar</Text>
                )}
              </Pressable>
            </View>

            {/* Delete Button */}
            <Pressable
              style={[
                styles.webDeleteButton,
                isFormDisabled && styles.deleteButtonDisabled,
              ]}
              onPress={confirmDelete}
              disabled={isFormDisabled}
            >
              {isDeleting ? (
                <Spinner size="small" color={COLORS.danger} />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                  <Text style={styles.webDeleteButtonText}>Eliminar niño</Text>
                </>
              )}
            </Pressable>

            {/* Privacy Note */}
            <Text style={styles.webPrivacyText}>
              Los datos son confidenciales y se usan únicamente para el seguimiento nutricional.
            </Text>
          </View>
        </ScrollView>

        {/* Right side - Illustration */}
        <View style={styles.webImageSection}>
          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.familyImage}
            resizeMode="cover"
          />
          <View style={styles.webImageGradient} />
          <View style={styles.webImageContent}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.webImageLogo}
              resizeMode="contain"
            />
            <Text style={styles.webImageTagline}>
              Cuidando la nutrición de tus pequeños
            </Text>
          </View>
        </View>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorLoadText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },
  backButtonError: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  backButtonErrorText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.primary,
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
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 28,
    paddingVertical: 16,
    marginTop: 12,
    gap: 8,
  },
  deleteButtonPressed: {
    backgroundColor: '#FECACA',
  },
  deleteButtonDisabled: {
    opacity: 0.7,
  },
  deleteButtonText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '600',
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
  // Delete Modal
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteModalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  deleteModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  deleteModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  deleteModalText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  deleteModalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  deleteModalCancelText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  deleteModalConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
  },
  deleteModalConfirmText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.white,
  },
  // Web Styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webFormSection: {
    flex: 1,
    maxWidth: 520,
    minWidth: 360,
    backgroundColor: COLORS.white,
  },
  webFormScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 64,
    paddingVertical: 48,
  },
  webFormWrapper: {
    width: '100%',
    maxWidth: 400,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 40,
    alignSelf: 'flex-start',
  },
  webBackText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  webTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 32,
  },
  webErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    gap: 8,
  },
  webErrorText: {
    fontSize: 14,
    color: COLORS.danger,
  },
  webLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  webTextInput: {
    fontSize: 15,
    color: '#111827',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
    color: '#9CA3AF',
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
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: COLORS.white,
    gap: 8,
  },
  webGenderSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  webGenderSelectedFemale: {
    borderColor: '#EC4899',
    backgroundColor: '#FDF2F8',
  },
  webGenderText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  webGenderTextSelected: {
    color: '#1D4ED8',
  },
  webGenderTextSelectedFemale: {
    color: '#BE185D',
  },
  webButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  webCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  webCancelButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
  webSubmitButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  webSubmitButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '500',
  },
  webDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 8,
    paddingVertical: 12,
    marginBottom: 24,
    gap: 8,
  },
  webDeleteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.danger,
  },
  webPrivacyText: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  webImageSection: {
    flex: 1,
    position: 'relative',
    display: 'flex',
  },
  webImageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  webImageContent: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    zIndex: 2,
  },
  webImageLogo: {
    width: 160,
    height: 64,
    marginBottom: 8,
  },
  webImageTagline: {
    fontSize: 16,
    color: COLORS.white,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  familyImage: {
    width: '100%',
    height: '100%',
  },
});
