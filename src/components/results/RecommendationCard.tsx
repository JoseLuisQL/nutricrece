import { YStack, XStack, Text } from 'tamagui';
import { View as RNView, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { RiskLevel } from '@/types';

/**
 * Recommendation configuration based on risk level
 */
interface RecommendationConfig {
  title: string;
  recommendations: string[];
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  backgroundColor: string;
  borderColor: string;
}

/**
 * Get recommendation configuration based on risk level
 * - very_low/low: continuar alimentacion saludable
 * - medium: consultar nutricionista
 * - high: consultar medico para examen de sangre
 */
export function getRecommendations(riskLevel: RiskLevel): RecommendationConfig {
  switch (riskLevel) {
    case 'very_low':
      return {
        title: 'Continúe con Hábitos Saludables',
        recommendations: [
          'Mantener una alimentación balanceada y rica en hierro',
          'Incluir carnes rojas magras, legumbres y vegetales de hoja verde',
          'Consumir alimentos ricos en vitamina C para mejorar la absorción de hierro',
          'Realizar controles preventivos periódicos',
        ],
        icon: 'check-circle',
        iconColor: '#059669',
        backgroundColor: 'rgba(5, 150, 105, 0.08)',
        borderColor: 'rgba(5, 150, 105, 0.3)',
      };

    case 'low':
      return {
        title: 'Continúe con Alimentación Saludable',
        recommendations: [
          'Mantener una dieta rica en hierro y nutrientes esenciales',
          'Incluir carnes, huevos, legumbres y cereales fortificados',
          'Combinar alimentos ricos en hierro con vitamina C',
          'Programar evaluaciones de seguimiento cada 6 meses',
        ],
        icon: 'thumbs-up',
        iconColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.08)',
        borderColor: 'rgba(34, 197, 94, 0.3)',
      };

    case 'medium':
      return {
        title: 'Consulte con un Nutricionista',
        recommendations: [
          'Agendar una cita con un nutricionista para evaluación dietética',
          'Revisar y optimizar la ingesta de alimentos ricos en hierro',
          'Considerar suplementos alimenticios bajo supervisión profesional',
          'Realizar un seguimiento más frecuente (cada 3 meses)',
          'Mantener un registro de la alimentación diaria',
        ],
        icon: 'user',
        iconColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        borderColor: 'rgba(245, 158, 11, 0.3)',
      };

    case 'high':
      return {
        title: 'Consulte a un Médico',
        recommendations: [
          'Solicitar una cita médica urgente para evaluación clínica',
          'Realizar un examen de sangre completo (hemograma)',
          'Seguir las indicaciones médicas sobre tratamiento',
          'No automedicarse con suplementos de hierro sin supervisión',
          'Acudir a controles de seguimiento según indicación médica',
        ],
        icon: 'alert-triangle',
        iconColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        borderColor: 'rgba(239, 68, 68, 0.3)',
      };
  }
}

export interface RecommendationCardProps {
  riskLevel: RiskLevel;
}

/**
 * RecommendationCard component
 * Displays recommendations based on the evaluation risk level
 */
export function RecommendationCard({ riskLevel }: RecommendationCardProps) {
  const config = getRecommendations(riskLevel);

  return (
    <YStack
      backgroundColor={config.backgroundColor}
      padding="$4"
      borderRadius="$4"
      borderWidth={1}
      borderColor={config.borderColor}
      gap="$3"
    >
      {/* Header with icon and title */}
      <XStack alignItems="center" gap="$3">
        <RNView style={[styles.iconContainer, { backgroundColor: config.iconColor }]}>
          <Feather name={config.icon} size={20} color="white" />
        </RNView>
        <Text fontSize="$5" fontWeight="700" color="$textPrimary" flex={1}>
          {config.title}
        </Text>
      </XStack>

      {/* Recommendations list */}
      <YStack gap="$2">
        {config.recommendations.map((recommendation, index) => (
          <XStack key={index} alignItems="flex-start" gap="$2">
            <Feather
              name="chevron-right"
              size={16}
              color={config.iconColor}
              style={styles.bulletIcon}
            />
            <Text fontSize="$3" color="$textSecondary" flex={1} lineHeight={20}>
              {recommendation}
            </Text>
          </XStack>
        ))}
      </YStack>
    </YStack>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletIcon: {
    marginTop: 2,
  },
});
