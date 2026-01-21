import { useCallback } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { YStack, XStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';

const COLORS = {
  primary: '#2B8B7B',
  primaryHover: '#247A6B',
  primaryLight: '#B8E0D4',
  background: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
};

export default function EvaluationsScreen() {
  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleViewHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  return (
    <YStack flex={1} backgroundColor={COLORS.background} padding="$4">
      {/* Header */}
      <YStack marginBottom="$6">
        <Text fontSize="$6" fontWeight="700" color={COLORS.textPrimary}>
          Evaluaciones
        </Text>
        <Text fontSize="$3" color={COLORS.textSecondary} marginTop="$1">
          Realiza estudios preventivos de anemia para tus hijos
        </Text>
      </YStack>

      {/* Hero Card */}
      <Pressable
        onPress={handleNewEvaluation}
        style={({ pressed }) => [styles.heroCard, pressed && styles.heroCardPressed]}
      >
        <View style={styles.heroIconContainer}>
          <Feather name="eye" size={48} color={COLORS.white} />
        </View>
        <YStack alignItems="center" marginTop="$4">
          <Text fontSize="$5" fontWeight="700" color={COLORS.white}>
            Nuevo Estudio Preventivo
          </Text>
          <Text fontSize="$3" color="rgba(255,255,255,0.8)" textAlign="center" marginTop="$1">
            Evaluación rápida y sin dolor mediante análisis de imagen ocular
          </Text>
        </YStack>
        <XStack
          backgroundColor="rgba(255,255,255,0.2)"
          paddingHorizontal="$4"
          paddingVertical="$2"
          borderRadius="$4"
          marginTop="$4"
          alignItems="center"
          gap="$2"
        >
          <Text color={COLORS.white} fontWeight="600">
            Comenzar Evaluación
          </Text>
          <Feather name="arrow-right" size={18} color={COLORS.white} />
        </XStack>
      </Pressable>

      {/* Info Section */}
      <YStack
        backgroundColor={COLORS.white}
        padding="$4"
        borderRadius="$4"
        marginTop="$4"
        shadowColor="#000"
        shadowOffset={{ width: 0, height: 2 }}
        shadowOpacity={0.08}
        shadowRadius={8}
        elevation={2}
      >
        <Text fontSize="$4" fontWeight="600" color={COLORS.textPrimary} marginBottom="$3">
          ¿Cómo funciona?
        </Text>

        <XStack gap="$3" alignItems="flex-start" marginBottom="$3">
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <YStack flex={1}>
            <Text fontSize="$3" fontWeight="500" color={COLORS.textPrimary}>
              Selecciona al niño/a
            </Text>
            <Text fontSize="$2" color={COLORS.textSecondary}>
              Elige cuál de tus hijos será evaluado
            </Text>
          </YStack>
        </XStack>

        <XStack gap="$3" alignItems="flex-start" marginBottom="$3">
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <YStack flex={1}>
            <Text fontSize="$3" fontWeight="500" color={COLORS.textPrimary}>
              Captura la imagen
            </Text>
            <Text fontSize="$2" color={COLORS.textSecondary}>
              Fotografía la conjuntiva ocular siguiendo las instrucciones
            </Text>
          </YStack>
        </XStack>

        <XStack gap="$3" alignItems="flex-start">
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <YStack flex={1}>
            <Text fontSize="$3" fontWeight="500" color={COLORS.textPrimary}>
              Recibe el resultado
            </Text>
            <Text fontSize="$2" color={COLORS.textSecondary}>
              Obtén una evaluación preventiva con recomendaciones
            </Text>
          </YStack>
        </XStack>
      </YStack>

      {/* History Button */}
      <Pressable
        onPress={handleViewHistory}
        style={({ pressed }) => [styles.historyButton, pressed && styles.historyButtonPressed]}
      >
        <XStack alignItems="center" gap="$3">
          <View style={styles.historyIcon}>
            <Feather name="clock" size={24} color={COLORS.primary} />
          </View>
          <YStack flex={1}>
            <Text fontSize="$3" fontWeight="600" color={COLORS.textPrimary}>
              Ver Historial de Estudios
            </Text>
            <Text fontSize="$2" color={COLORS.textSecondary}>
              Consulta evaluaciones anteriores
            </Text>
          </YStack>
          <Feather name="chevron-right" size={20} color={COLORS.textSecondary} />
        </XStack>
      </Pressable>

      {/* Disclaimer */}
      <YStack
        backgroundColor="rgba(43, 139, 123, 0.1)"
        padding="$3"
        borderRadius="$3"
        marginTop="$4"
      >
        <XStack gap="$2" alignItems="flex-start">
          <Feather name="info" size={16} color={COLORS.primary} style={{ marginTop: 2 }} />
          <Text fontSize="$2" color={COLORS.textSecondary} flex={1} lineHeight={18}>
            <Text fontWeight="600">Importante:</Text> Esta evaluación es preventiva y
            educativa. No reemplaza un diagnóstico médico profesional.
          </Text>
        </XStack>
      </YStack>
    </YStack>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  heroCardPressed: {
    backgroundColor: COLORS.primaryHover,
  },
  heroIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  historyButton: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  historyButtonPressed: {
    backgroundColor: '#F9FAFB',
  },
  historyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
