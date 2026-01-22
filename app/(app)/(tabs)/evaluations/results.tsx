import { useCallback } from 'react';
import { StyleSheet, View, Text, ScrollView, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { Diagnosis, RiskLevel } from '@/types';

const COLORS = {
  primary: '#0D9488',
  primaryDark: '#0B7A70',
  background: '#E8F5F3',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  success: '#10B981',
  successBg: '#ECFDF5',
  warning: '#F59E0B',
  warningBg: '#FEF3C7',
  danger: '#EF4444',
  dangerBg: '#FEE2E2',
  purple: '#8B5CF6',
};

const RISK_LEVEL_CONFIG: Record<
  RiskLevel,
  { color: string; backgroundColor: string; label: string; description: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  very_low: {
    color: COLORS.success,
    backgroundColor: COLORS.successBg,
    label: 'Muy Bajo',
    description: 'Los indicadores estan dentro de los rangos normales. Continua con los habitos saludables.',
    icon: 'checkmark-circle',
  },
  low: {
    color: COLORS.success,
    backgroundColor: COLORS.successBg,
    label: 'Bajo',
    description: 'Los indicadores sugieren bajo riesgo de anemia. Mantiene una alimentacion balanceada.',
    icon: 'checkmark-circle',
  },
  medium: {
    color: COLORS.warning,
    backgroundColor: COLORS.warningBg,
    label: 'Medio',
    description: 'Se recomienda seguimiento y consulta con un profesional de salud para evaluacion.',
    icon: 'alert-circle',
  },
  high: {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
    label: 'Alto',
    description: 'Se recomienda consulta medica inmediata para evaluacion adicional y pruebas de laboratorio.',
    icon: 'warning',
  },
};

export default function ResultsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    diagnosis: Diagnosis;
    probability: string;
    riskLevel: RiskLevel;
    isSimulation: string;
    childId: string;
  }>();

  const _diagnosis = (params.diagnosis || 'negative') as Diagnosis;
  const probability = parseFloat(params.probability || '0');
  const riskLevel = (params.riskLevel || 'low') as RiskLevel;
  const isSimulation = params.isSimulation === 'true';
  const config = RISK_LEVEL_CONFIG[riskLevel];

  const handleNewCapture = useCallback(() => {
    router.replace('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleGoHome = useCallback(() => {
    router.replace('/(app)/(tabs)/evaluations');
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Success icon */}
        <View style={[styles.iconContainer, { backgroundColor: config.backgroundColor }]}>
          <Ionicons name={config.icon} size={80} color={config.color} />
        </View>

        {/* Title */}
        <Text style={styles.title}>
          {riskLevel === 'high' || riskLevel === 'medium' 
            ? 'Resultado de la evaluacion' 
            : 'Imagen guardada exitosamente!'}
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          {config.description}
        </Text>

        {/* Simulation badge */}
        {isSimulation && (
          <View style={styles.simulationBadge}>
            <Ionicons name="flash" size={14} color={COLORS.purple} />
            <Text style={styles.simulationText}>Modo Simulacion</Text>
          </View>
        )}

        {/* Result card */}
        <View style={[styles.resultCard, { borderColor: config.color }]}>
          <View style={styles.resultHeader}>
            <View style={[styles.resultIconContainer, { backgroundColor: config.color }]}>
              <Ionicons name={config.icon} size={24} color={COLORS.white} />
            </View>
            <View style={styles.resultInfo}>
              <Text style={styles.resultLabel}>Nivel de Riesgo</Text>
              <Text style={[styles.resultValue, { color: config.color }]}>{config.label}</Text>
            </View>
          </View>

          {/* Probability bar */}
          <View style={styles.probabilityContainer}>
            <View style={styles.probabilityHeader}>
              <Text style={styles.probabilityLabel}>Probabilidad de anemia</Text>
              <Text style={styles.probabilityValue}>{probability.toFixed(1)}%</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBarFill, 
                  { width: `${Math.min(probability, 100)}%`, backgroundColor: config.color }
                ]} 
              />
            </View>
          </View>
        </View>

        {/* Info card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Que sigue?</Text>
          <Text style={styles.infoText}>
            {riskLevel === 'high' || riskLevel === 'medium'
              ? 'Te recomendamos consultar con un profesional de salud para realizar pruebas de laboratorio y obtener un diagnostico definitivo.'
              : 'Nuestro equipo revisara la imagen y te notificara los resultados en un plazo de 24-48 horas. Recuerda mantener una alimentacion saludable.'}
          </Text>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerContainer}>
          <Ionicons name="information-circle" size={20} color={COLORS.warning} />
          <Text style={styles.disclaimerText}>
            Este resultado es una evaluacion preventiva y NO constituye un diagnostico medico.
            Consulte siempre a un profesional de salud.
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <Pressable 
            style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]} 
            onPress={handleNewCapture}
          >
            <Ionicons name="camera" size={20} color={COLORS.white} />
            <Text style={styles.primaryButtonText}>Nueva captura</Text>
          </Pressable>

          <Pressable 
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]} 
            onPress={handleGoHome}
          >
            <Ionicons name="home" size={20} color={COLORS.primary} />
            <Text style={styles.secondaryButtonText}>Ir al inicio</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.black,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
  },
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    marginBottom: 24,
  },
  simulationText: {
    fontSize: 12,
    color: COLORS.purple,
    fontWeight: '500',
  },
  resultCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginBottom: 16,
    borderWidth: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  resultInfo: {
    flex: 1,
  },
  resultLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  resultValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  probabilityContainer: {
    gap: 8,
  },
  probabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  probabilityLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  probabilityValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: COLORS.grayLight,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginBottom: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 22,
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.warningBg,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    width: '100%',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    lineHeight: 20,
  },
  actionsContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 9999,
    gap: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
});
