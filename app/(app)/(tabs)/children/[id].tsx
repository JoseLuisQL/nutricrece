import { useState, useCallback, useEffect, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  Layout,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import type { Child, EvaluationResult, RiskLevel } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  male: '#3B82F6',
  maleLight: '#DBEAFE',
  female: '#EC4899',
  femaleLight: '#FCE7F3',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
};

const RISK_LEVEL_CONFIG: Record<RiskLevel, { color: string; bgColor: string; label: string }> = {
  very_low: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Muy Bajo' },
  low: { color: COLORS.success, bgColor: COLORS.successLight, label: 'Bajo' },
  medium: { color: COLORS.warning, bgColor: COLORS.warningLight, label: 'Medio' },
  high: { color: COLORS.danger, bgColor: COLORS.dangerLight, label: 'Alto' },
};

function calculateAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function formatBirthDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  return `${day} de ${months[month - 1]} de ${year}`;
}

function formatEvaluationDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Info Row Component
interface InfoRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  delay?: number;
}

const InfoRow = memo(function InfoRow({ icon, label, value, delay = 0 }: InfoRowProps) {
  return (
    <Animated.View
      style={styles.infoRow}
      entering={FadeInDown.delay(delay).duration(400)}
      layout={Layout.springify()}
    >
      <View style={styles.infoIconContainer}>
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </Animated.View>
  );
});

// Recent Evaluation Card
interface RecentEvaluationProps {
  evaluation: EvaluationResult;
  onPress: () => void;
  delay?: number;
}

const RecentEvaluationCard = memo(function RecentEvaluationCard({
  evaluation,
  onPress,
  delay = 0
}: RecentEvaluationProps) {
  const config = RISK_LEVEL_CONFIG[evaluation.risk_level];

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(400)}
      layout={Layout.springify()}
    >
      <Pressable
        style={({ pressed }) => [styles.evaluationCard, pressed && styles.evaluationCardPressed]}
        onPress={onPress}
      >
        <View style={[styles.evaluationBadge, { backgroundColor: config.bgColor }]}>
          <Ionicons
            name={evaluation.risk_level === 'high' ? 'warning' : evaluation.risk_level === 'medium' ? 'alert-circle' : 'checkmark-circle'}
            size={16}
            color={config.color}
          />
        </View>
        <View style={styles.evaluationInfo}>
          <Text style={styles.evaluationDate}>{formatEvaluationDate(evaluation.evaluated_at)}</Text>
          <Text style={[styles.evaluationRisk, { color: config.color }]}>{config.label}</Text>
        </View>
        <View style={styles.evaluationArrow}>
          <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
});

export default function ChildDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [recentEvaluations, setRecentEvaluations] = useState<EvaluationResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const { token } = useAuthStore();
  const media = useMedia();

  // Fetch child data
  const fetchChild = useCallback(async () => {
    if (!id || !token) return;

    setIsLoading(true);
    setError(null);

    try {
      // Fetch child
      const childResponse = await fetch(`${API_BASE_URL}/api/v1/children/${id}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!childResponse.ok) {
        if (childResponse.status === 404) {
          setError('Nino no encontrado');
          return;
        }
        throw new Error('Error al cargar');
      }

      const childData: Child = await childResponse.json();
      setChild(childData);

      // Fetch recent evaluations
      try {
        const evalResponse = await fetch(
          `${API_BASE_URL}/api/v1/evaluations?child_id=${id}&limit=3`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        );

        if (evalResponse.ok) {
          const evalData = await evalResponse.json();
          const sorted = evalData.evaluations.sort(
            (a: EvaluationResult, b: EvaluationResult) =>
              new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
          );
          setRecentEvaluations(sorted);
        }
      } catch {
        // Ignore evaluation fetch errors
      }
    } catch {
      setError('No se pudo cargar la informacion');
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchChild();
  }, [fetchChild]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  const handleViewHistory = useCallback(() => {
    if (child) {
      router.push({
        pathname: '/(app)/(tabs)/history',
        params: { childId: child.id },
      });
    }
  }, [child]);

  const handleNewEvaluation = useCallback(() => {
    if (child) {
      router.push({
        pathname: '/(app)/(tabs)/evaluations/capture',
        params: { childId: child.id },
      });
    }
  }, [child]);

  const handleEditChild = useCallback(() => {
    if (child) {
      router.push(`/children/edit?id=${child.id}` as const);
    }
  }, [child]);

  const handleEvaluationPress = useCallback((evalId: string) => {
    router.push({
      pathname: '/(app)/(tabs)/history/[id]',
      params: { id: evalId },
    });
  }, []);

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
          setError('Tu sesion ha expirado');
          return;
        }
        setError('Error al eliminar. Intenta de nuevo.');
        return;
      }

      router.back();
    } catch {
      setError('No se pudo conectar con el servidor');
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
        `¿Estás seguro de que deseas eliminar a ${child?.name}? Esta acción no se puede deshacer.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: handleDelete },
        ]
      );
    }
  }, [child?.name, handleDelete]);

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  // Error state
  if (error || !child) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error || 'Niño no encontrado'}</Text>
        <Pressable
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}
          onPress={handleGoBack}
        >
          <Text style={styles.secondaryButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  const age = calculateAge(child.birth_date);
  const isMale = child.gender === 'male';
  const genderColor = isMale ? COLORS.male : COLORS.female;
  const genderBgColor = isMale ? COLORS.maleLight : COLORS.femaleLight;

  // Delete Confirmation Modal (Web)
  const renderDeleteModal = () => (
    <Modal visible={showDeleteModal} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalIcon}>
            <Ionicons name="warning" size={32} color={COLORS.danger} />
          </View>
          <Text style={styles.modalTitle}>Eliminar niño</Text>
          <Text style={styles.modalText}>
            ¿Estás seguro de que deseas eliminar a {child.name}? Esta acción no se puede deshacer.
          </Text>
          <View style={styles.modalButtons}>
            <Pressable
              style={styles.modalCancelButton}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </Pressable>
            <Pressable style={styles.modalConfirmButton} onPress={handleDelete}>
              <Text style={styles.modalConfirmText}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Web Layout - Centered card
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {renderDeleteModal()}
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
            {/* Back button */}
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
              <Text style={styles.webBackText}>Mis Niños</Text>
            </Pressable>

            {/* Profile Header */}
            <View style={styles.webProfileHeader}>
              <View style={[styles.webAvatar, { backgroundColor: genderBgColor }]}>
                <View style={[styles.webAvatarInner, { backgroundColor: genderColor }]}>
                  <Ionicons name={isMale ? 'male' : 'female'} size={40} color={COLORS.white} />
                </View>
              </View>
              <Text style={styles.webName}>{child.name}</Text>
              <Text style={styles.webAgeGender}>
                {age} {age === 1 ? 'ano' : 'anos'} • {isMale ? 'Nino' : 'Nina'}
              </Text>
            </View>

            {/* Info Grid */}
            <View style={styles.webInfoGrid}>
              <View style={styles.webInfoItem}>
                <View style={styles.webInfoIcon}>
                  <Ionicons name="calendar" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.webInfoLabel}>Fecha de Nacimiento</Text>
                <Text style={styles.webInfoValue}>{formatBirthDate(child.birth_date)}</Text>
              </View>
              <View style={styles.webInfoItem}>
                <View style={styles.webInfoIcon}>
                  <Ionicons name={isMale ? 'male' : 'female'} size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.webInfoLabel}>Genero</Text>
                <Text style={styles.webInfoValue}>{isMale ? 'Masculino' : 'Femenino'}</Text>
              </View>
            </View>

            {/* History Button - Prominent */}
            <Pressable
              style={({ pressed }) => [styles.webHistoryButton, pressed && styles.webHistoryButtonPressed]}
              onPress={handleViewHistory}
            >
              <Ionicons name="time" size={24} color={COLORS.white} />
              <View style={styles.webHistoryTextContainer}>
                <Text style={styles.webHistoryButtonText}>Ver Historial de Evaluaciones</Text>
                <Text style={styles.webHistoryButtonSubtext}>
                  {recentEvaluations.length > 0
                    ? `${recentEvaluations.length} evaluaciones recientes`
                    : 'Sin evaluaciones aún'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
            </Pressable>

            {/* Recent Evaluations */}
            {recentEvaluations.length > 0 && (
              <View style={styles.webRecentSection}>
                <Text style={styles.webSectionTitle}>Evaluaciones Recientes</Text>
                <View style={styles.webRecentList}>
                  {recentEvaluations.map((evaluation) => {
                    const config = RISK_LEVEL_CONFIG[evaluation.risk_level];
                    return (
                      <Pressable
                        key={evaluation.id}
                        style={({ pressed }) => [styles.webEvalCard, pressed && styles.webEvalCardPressed]}
                        onPress={() => handleEvaluationPress(evaluation.id)}
                      >
                        <View style={[styles.webEvalBadge, { backgroundColor: config.bgColor }]}>
                          <Ionicons
                            name={evaluation.risk_level === 'high' ? 'warning' : evaluation.risk_level === 'medium' ? 'alert-circle' : 'checkmark-circle'}
                            size={18}
                            color={config.color}
                          />
                        </View>
                        <View style={styles.webEvalInfo}>
                          <Text style={styles.webEvalDate}>{formatEvaluationDate(evaluation.evaluated_at)}</Text>
                          <Text style={[styles.webEvalRisk, { color: config.color }]}>{config.label}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.webActionsRow}>
              <Pressable
                style={({ pressed }) => [styles.webNewEvalButton, pressed && styles.webNewEvalButtonPressed]}
                onPress={handleNewEvaluation}
              >
                <Ionicons name="camera" size={20} color={COLORS.white} />
                <Text style={styles.webNewEvalButtonText}>Nueva Evaluacion</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.webEditButton, pressed && styles.webEditButtonPressed]}
                onPress={handleEditChild}
              >
                <Ionicons name="create-outline" size={20} color={COLORS.primary} />
                <Text style={styles.webEditButtonText}>Editar</Text>
              </Pressable>
            </View>

            {/* Delete Button */}
            <Pressable
              style={({ pressed }) => [styles.webDeleteButton, pressed && styles.webDeleteButtonPressed]}
              onPress={confirmDelete}
              disabled={isDeleting}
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
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card
  return (
    <View style={styles.container}>
      {renderDeleteModal()}

      {/* Curved Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Pressable style={styles.editButton} onPress={handleEditChild}>
          <Ionicons name="create-outline" size={22} color={COLORS.white} />
        </Pressable>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Floating Card */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={[styles.avatar, { backgroundColor: genderBgColor }]}>
              <View style={[styles.avatarInner, { backgroundColor: genderColor }]}>
                <Ionicons name={isMale ? 'male' : 'female'} size={32} color={COLORS.white} />
              </View>
            </View>
            <Text style={styles.childName}>{child.name}</Text>
            <Text style={styles.childAgeGender}>
              {age} {age === 1 ? 'ano' : 'anos'} • {isMale ? 'Nino' : 'Nina'}
            </Text>
          </View>

          {/* Child Info */}
          <View style={styles.infoSection}>
            <InfoRow
              icon="calendar"
              label="Fecha de Nacimiento"
              value={formatBirthDate(child.birth_date)}
              delay={100}
            />
            <InfoRow
              icon={isMale ? 'male' : 'female'}
              label="Genero"
              value={isMale ? 'Masculino' : 'Femenino'}
              delay={200}
            />
          </View>

          {/* History Button - Prominent */}
          <Animated.View entering={FadeInDown.delay(300).duration(400)}>
            <Pressable
              style={({ pressed }) => [styles.historyButton, pressed && styles.historyButtonPressed]}
              onPress={handleViewHistory}
            >
              <View style={styles.historyIconContainer}>
                <Ionicons name="time" size={24} color={COLORS.white} />
              </View>
              <View style={styles.historyTextContainer}>
                <Text style={styles.historyButtonText}>Ver Historial de Evaluaciones</Text>
                <Text style={styles.historyButtonSubtext}>
                  {recentEvaluations.length > 0
                    ? `${recentEvaluations.length} evaluaciones recientes`
                    : 'Sin evaluaciones aún'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
            </Pressable>
          </Animated.View>

          {/* Recent Evaluations */}
          {recentEvaluations.length > 0 && (
            <View style={styles.recentSection}>
              <Animated.Text
                style={styles.sectionTitle}
                entering={FadeInDown.delay(400).duration(400)}
              >
                Evaluaciones Recientes
              </Animated.Text>
              <View style={styles.recentList}>
                {recentEvaluations.map((evaluation, index) => (
                  <RecentEvaluationCard
                    key={evaluation.id}
                    evaluation={evaluation}
                    onPress={() => handleEvaluationPress(evaluation.id)}
                    delay={450 + index * 100}
                  />
                ))}
              </View>
            </View>
          )}

          {/* New Evaluation Button */}
          <Animated.View entering={FadeInDown.delay(recentEvaluations.length > 0 ? 700 : 400).duration(400)}>
            <Pressable
              style={({ pressed }) => [styles.newEvalButton, pressed && styles.newEvalButtonPressed]}
              onPress={handleNewEvaluation}
            >
              <Ionicons name="camera" size={20} color={COLORS.white} />
              <Text style={styles.newEvalButtonText}>Nueva Evaluacion</Text>
            </Pressable>
          </Animated.View>

          {/* Delete Button */}
          <Animated.View entering={FadeInDown.delay(recentEvaluations.length > 0 ? 800 : 500).duration(400)}>
            <Pressable
              style={({ pressed }) => [styles.deleteButton, pressed && styles.deleteButtonPressed]}
              onPress={confirmDelete}
              disabled={isDeleting}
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
          </Animated.View>

          {/* Info Tip */}
          <Animated.View
            style={styles.infoTip}
            entering={FadeIn.delay(recentEvaluations.length > 0 ? 900 : 600).duration(400)}
          >
            <Ionicons name="information-circle" size={18} color={COLORS.primary} />
            <Text style={styles.infoTipText}>
              Las evaluaciones se usan únicamente para seguimiento nutricional preventivo.
            </Text>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },

  // Header - Curved green header with logo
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
  editButton: {
    position: 'absolute',
    right: 20,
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

  // ScrollView for floating card
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Floating Card
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  childAgeGender: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },

  // Info Section
  infoSection: {
    gap: 12,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },

  // History Button - Prominent
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  historyButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  historyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  historyTextContainer: {
    flex: 1,
  },
  historyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 2,
  },
  historyButtonSubtext: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },

  // Recent Evaluations
  recentSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  recentList: {
    gap: 10,
  },
  evaluationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 14,
    padding: 14,
  },
  evaluationCardPressed: {
    backgroundColor: COLORS.border,
  },
  evaluationBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  evaluationInfo: {
    flex: 1,
  },
  evaluationDate: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  evaluationRisk: {
    fontSize: 13,
    fontWeight: '500',
  },
  evaluationArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Buttons
  newEvalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 8,
    marginBottom: 12,
  },
  newEvalButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  newEvalButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 28,
    paddingVertical: 14,
    gap: 8,
    marginBottom: 16,
  },
  deleteButtonPressed: {
    backgroundColor: '#FECACA',
  },
  deleteButtonText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '600',
  },

  // Info Tip
  infoTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  infoTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primaryDark,
    lineHeight: 18,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  modalText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.white,
  },

  // Web Styles
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 32,
    minHeight: '100%',
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 40,
    width: '100%',
    maxWidth: 600,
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
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  webBackText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
  webProfileHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  webAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  webAvatarInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webName: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webAgeGender: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  webInfoGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  webInfoItem: {
    flex: 1,
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  webInfoIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  webInfoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  webInfoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  webHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  webHistoryButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webHistoryTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  webHistoryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 2,
  },
  webHistoryButtonSubtext: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  webRecentSection: {
    marginBottom: 24,
  },
  webSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  webRecentList: {
    gap: 12,
  },
  webEvalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 14,
    padding: 16,
  },
  webEvalCardPressed: {
    backgroundColor: COLORS.border,
  },
  webEvalBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  webEvalInfo: {
    flex: 1,
  },
  webEvalDate: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  webEvalRisk: {
    fontSize: 14,
    fontWeight: '500',
  },
  webActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  webNewEvalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 28,
    gap: 8,
  },
  webNewEvalButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webNewEvalButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  webEditButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    gap: 8,
  },
  webEditButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  webEditButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  webDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 28,
    paddingVertical: 14,
    gap: 8,
  },
  webDeleteButtonPressed: {
    backgroundColor: '#FECACA',
  },
  webDeleteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.danger,
  },
});
