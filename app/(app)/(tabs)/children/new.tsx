import { useState, useMemo } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { YStack, Text, XStack, Spinner, Checkbox, Label } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { useAuthStore } from '@stores/authStore';
import type { Gender } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

type FieldName = 'name' | 'birthDate' | 'gender' | 'consent' | 'general';

interface FormError {
  message: string;
  field?: FieldName;
}

/**
 * Get the maximum date for birth (child must be at least 2 years old).
 */
function getMaxBirthDate(): Date {
  const today = new Date();
  return new Date(today.getFullYear() - 2, today.getMonth(), today.getDate());
}

/**
 * Get the minimum date for birth (child must be at most 18 years old).
 */
function getMinBirthDate(): Date {
  const today = new Date();
  return new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
}

/**
 * Format date to YYYY-MM-DD string for API.
 */
function formatDateForApi(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date for display in Spanish.
 */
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

/**
 * Get gender display name in Spanish.
 */
function getGenderDisplayName(gender: Gender): string {
  switch (gender) {
    case 'male':
      return 'Masculino';
    case 'female':
      return 'Femenino';
    case 'other':
      return 'Otro';
  }
}

export default function NewChildScreen() {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { token } = useAuthStore();

  const maxDate = useMemo(() => getMaxBirthDate(), []);
  const minDate = useMemo(() => getMinBirthDate(), []);
  const defaultDate = useMemo(() => {
    // Default to 5 years ago as a reasonable starting point
    const today = new Date();
    return new Date(today.getFullYear() - 5, today.getMonth(), today.getDate());
  }, []);

  const validateForm = (): boolean => {
    if (!name.trim()) {
      setError({ message: 'El nombre del niño es requerido', field: 'name' });
      return false;
    }

    if (name.trim().length > 100) {
      setError({ message: 'El nombre no puede exceder 100 caracteres', field: 'name' });
      return false;
    }

    if (!birthDate) {
      setError({ message: 'La fecha de nacimiento es requerida', field: 'birthDate' });
      return false;
    }

    if (!gender) {
      setError({ message: 'El género es requerido', field: 'gender' });
      return false;
    }

    if (!consentGiven) {
      setError({
        message: 'Debes autorizar la evaluación de anemia para continuar',
        field: 'consent',
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    setError(null);

    if (!validateForm()) {
      return;
    }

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
          consent_given: consentGiven,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setError({
            message: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
            field: 'general',
          });
          return;
        }
        if (response.status === 422) {
          const detail = data.detail;
          if (Array.isArray(detail) && detail.length > 0) {
            const firstError = detail[0];
            const msg = firstError.msg || 'Por favor verifica los datos ingresados';
            // Map backend field names to frontend field names
            const loc = firstError.loc || [];
            let field: FieldName = 'general';
            if (loc.includes('name')) field = 'name';
            else if (loc.includes('birth_date')) field = 'birthDate';
            else if (loc.includes('gender')) field = 'gender';
            else if (loc.includes('consent_given')) field = 'consent';
            setError({ message: msg, field });
          } else if (typeof detail === 'string') {
            setError({ message: detail, field: 'general' });
          } else {
            setError({ message: 'Por favor verifica los datos ingresados', field: 'general' });
          }
          return;
        }
        setError({
          message: 'Error al registrar el niño. Por favor intenta de nuevo.',
          field: 'general',
        });
        return;
      }

      // Success - navigate back to children list
      router.back();
    } catch (_err) {
      setError({
        message: 'No se pudo conectar con el servidor. Por favor verifica tu conexión.',
        field: 'general',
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

  const handleDateChange = (_event: unknown, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setBirthDate(selectedDate);
      clearFieldError('birthDate');
    }
  };

  const handleCloseDatePicker = () => {
    setShowDatePicker(false);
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
        >
          <YStack gap="$4" maxWidth={500} width="100%" alignSelf="center">
            {/* Header */}
            <YStack gap="$2" marginBottom="$2">
              <Text fontSize="$6" fontWeight="700" color="$textPrimary">
                Registrar Niño
              </Text>
              <Text fontSize="$3" color="$textSecondary">
                Ingresa los datos de tu hijo/a para poder realizar evaluaciones de anemia.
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
            <YStack gap="$4">
              {/* Name Field */}
              <Input
                label="Nombre completo"
                placeholder="Nombre del niño/a"
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  clearFieldError('name');
                }}
                error={error?.field === 'name'}
                errorMessage={error?.field === 'name' ? error.message : undefined}
                autoComplete="name"
                fullWidth
                disabled={isLoading}
              />

              {/* Birth Date Field */}
              <YStack gap="$1">
                <Text fontSize="$2" fontWeight="500" color="$textSecondary">
                  Fecha de nacimiento
                </Text>
                <Pressable
                  onPress={() => {
                    if (!isLoading) {
                      setShowDatePicker(true);
                      clearFieldError('birthDate');
                    }
                  }}
                >
                  <XStack
                    backgroundColor="$background"
                    borderWidth={1}
                    borderColor={error?.field === 'birthDate' ? '$danger' : '$borderColor'}
                    borderRadius="$2"
                    paddingHorizontal="$3"
                    paddingVertical="$2"
                    minHeight="$5"
                    alignItems="center"
                    justifyContent="space-between"
                    opacity={isLoading ? 0.5 : 1}
                  >
                    <Text
                      fontSize="$3"
                      color={birthDate ? '$color' : '$placeholderColor'}
                    >
                      {birthDate ? formatDateForDisplay(birthDate) : 'Seleccionar fecha'}
                    </Text>
                    <Feather name="calendar" size={20} color="#757575" />
                  </XStack>
                </Pressable>
                {error?.field === 'birthDate' && (
                  <Text fontSize="$1" color="$danger">
                    {error.message}
                  </Text>
                )}
                <Text fontSize="$1" color="$textMuted">
                  El niño debe tener entre 2 y 18 años
                </Text>
              </YStack>

              {/* Date Picker */}
              {showDatePicker && (
                Platform.OS === 'ios' ? (
                  <YStack
                    backgroundColor="$background"
                    borderRadius="$2"
                    borderWidth={1}
                    borderColor="$borderColor"
                    padding="$2"
                  >
                    <XStack justifyContent="flex-end" paddingBottom="$2">
                      <Button
                        variant="outline"
                        size="small"
                        onPress={handleCloseDatePicker}
                      >
                        Listo
                      </Button>
                    </XStack>
                    <DateTimePicker
                      value={birthDate || defaultDate}
                      mode="date"
                      display="spinner"
                      onChange={handleDateChange}
                      maximumDate={maxDate}
                      minimumDate={minDate}
                      locale="es"
                    />
                  </YStack>
                ) : (
                  <DateTimePicker
                    value={birthDate || defaultDate}
                    mode="date"
                    display="default"
                    onChange={handleDateChange}
                    maximumDate={maxDate}
                    minimumDate={minDate}
                  />
                )
              )}

              {/* Gender Field */}
              <YStack gap="$1">
                <Text fontSize="$2" fontWeight="500" color="$textSecondary">
                  Género
                </Text>
                <XStack gap="$2" flexWrap="wrap">
                  {(['male', 'female', 'other'] as Gender[]).map((genderOption) => (
                    <Pressable
                      key={genderOption}
                      onPress={() => {
                        if (!isLoading) {
                          setGender(genderOption);
                          clearFieldError('gender');
                        }
                      }}
                    >
                      <XStack
                        backgroundColor={gender === genderOption ? '$primary' : '$background'}
                        borderWidth={1}
                        borderColor={
                          error?.field === 'gender'
                            ? '$danger'
                            : gender === genderOption
                            ? '$primary'
                            : '$borderColor'
                        }
                        borderRadius="$4"
                        paddingHorizontal="$4"
                        paddingVertical="$2"
                        opacity={isLoading ? 0.5 : 1}
                      >
                        <Text
                          fontSize="$3"
                          color={gender === genderOption ? 'white' : '$textPrimary'}
                          fontWeight={gender === genderOption ? '600' : '400'}
                        >
                          {getGenderDisplayName(genderOption)}
                        </Text>
                      </XStack>
                    </Pressable>
                  ))}
                </XStack>
                {error?.field === 'gender' && (
                  <Text fontSize="$1" color="$danger">
                    {error.message}
                  </Text>
                )}
              </YStack>

              {/* Consent Checkbox */}
              <YStack gap="$2" marginTop="$2">
                <XStack
                  alignItems="flex-start"
                  gap="$2"
                  pressStyle={{ opacity: 0.7 }}
                  onPress={() => {
                    if (!isLoading) {
                      setConsentGiven(!consentGiven);
                      clearFieldError('consent');
                    }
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
                      <Feather name="check" size={16} color="#4CAF50" />
                    </Checkbox.Indicator>
                  </Checkbox>
                  <Label
                    htmlFor="consent"
                    flex={1}
                    fontSize="$2"
                    color="$textSecondary"
                    pressStyle={{ opacity: 0.7 }}
                  >
                    Autorizo la evaluación de anemia de mi hijo/a mediante análisis de
                    imágenes. Entiendo que los resultados son orientativos y no sustituyen
                    un diagnóstico médico profesional.
                  </Label>
                </XStack>
                {error?.field === 'consent' && (
                  <Text fontSize="$1" color="$danger">
                    {error.message}
                  </Text>
                )}
              </YStack>
            </YStack>

            {/* Submit Button */}
            <Button
              variant="primary"
              size="large"
              fullWidth
              onPress={handleSubmit}
              disabled={isLoading}
              marginTop="$4"
            >
              {isLoading ? (
                <XStack gap="$2" alignItems="center">
                  <Spinner size="small" color="$white" />
                  <Text color="$white" fontWeight="600">
                    Registrando...
                  </Text>
                </XStack>
              ) : (
                'Registrar Niño'
              )}
            </Button>

            {/* Cancel Button */}
            <Button
              variant="outline"
              size="large"
              fullWidth
              onPress={() => router.back()}
              disabled={isLoading}
            >
              Cancelar
            </Button>
          </YStack>
        </YStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
