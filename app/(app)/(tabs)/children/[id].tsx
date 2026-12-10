import { useState, useCallback, useEffect, useMemo, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Modal,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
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
  calculateAge,
  formatBirthDate,
  getGenderColors,
  ChildAvatar,
  BackButton,
  ActionButton,
  InfoTip,
} from '@components/children';
import type { Child, EvaluationResult, RiskLevel } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const RISK_CONFIG: Record<RiskLevel, { color: string; bg: string; label: string; icon: string }> = {
  very_low: { color: COLORS.success, bg: COLORS.successLight, label: 'Muy Bajo', icon: 'checkmark-circle' },
  low: { color: COLORS.success, bg: COLORS.successLight, label: 'Bajo', icon: 'checkmark-circle' },
  medium: { color: COLORS.warning, bg: COLORS.warningLight, label: 'Medio', icon: 'alert-circle' },
  high: { color: COLORS.danger, bg: COLORS.dangerLight, label: 'Alto', icon: 'warning' },
};

function formatEvalDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Info Card Component with neumorphism
interface InfoCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color?: string;
}

const InfoCard = memo(function InfoCard({ icon, label, value, color }: InfoCardProps) {
  const isWebPlatform = Platform.OS === 'web';
  
  return (
    <View style={[
      styles.infoCard,
      NEUMORPHISM.raisedSoft,
      isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
    ]}>
      <View style={styles.infoCardIcon}>
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>
      <Text style={styles.infoCardLabel}>{label}</Text>
      <Text style={[styles.infoCardValue, color && { color }]}>{value}</Text>
    </View>
  );
});

// Evaluation Item Component with neumorphic pressed effect
interface EvalItemProps {
  evaluation: EvaluationResult;
  onPress: () => void;
  delay?: number;
}

const EvalItem = memo(function EvalItem({ evaluation, onPress, delay = 0 }: EvalItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const config = RISK_CONFIG[evaluation.risk_level];
  const isWebPlatform = Platform.OS === 'web';

  const getWebShadow = () => {
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.raisedSoft;
    return { boxShadow: '2px 2px 4px rgba(0,0,0,0.05), -2px -2px 4px rgba(255,255,255,0.7)' };
  };

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
      <Pressable
        style={[
          styles.evalItem,
          !isPressed && NEUMORPHISM.raisedSoft,
          isPressed && NEUMORPHISM.pressed,
          isHovered && styles.evalItemHover,
          isWebPlatform && getWebShadow(),
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={`Ver evaluación del ${formatEvalDate(evaluation.evaluated_at)}`}
      >
        <View style={[styles.evalBadge, { backgroundColor: config.bg }]}>
          <Ionicons name={config.icon as keyof typeof Ionicons.glyphMap} size={16} color={config.color} />
        </View>
        <View style={styles.evalInfo}>
          <Text style={styles.evalDate}>{formatEvalDate(evaluation.evaluated_at)}</Text>
          <Text style={[styles.evalRisk, { color: config.color }]}>{config.label}</Text>
        </View>
        <View style={styles.evalArrow}>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
});

export default function ChildDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [evaluations, setEvaluations] = useState<EvaluationResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const { token, user } = useAuthStore();
  const media = useMedia();
  const terminology = useMemo(() => getChildTerminology(user?.role), [user?.role]);

  const fetchChild = useCallback(async () => {
    if (!id || !token) return;

    setIsLoading(true);
    setError(null);

    try {
      const [childRes, evalRes] = await Promise.all([
        appFetch(`${API_BASE_URL}/api/v1/children/${id}`, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }),
        appFetch(`${API_BASE_URL}/api/v1/evaluations?child_id=${id}&limit=5`, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }),
      ]);

      if (!childRes.ok) {
        setError(childRes.status === 404 ? 'Registro no encontrado' : 'Error al cargar');
        return;
      }

      const childData: Child = await childRes.json();
      setChild(childData);

      if (evalRes.ok) {
        const evalData = await evalRes.json();
        const sorted = evalData.evaluations.sort(
          (a: EvaluationResult, b: EvaluationResult) =>
            new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
        );
        setEvaluations(sorted);
      }
    } catch {
      setError('No se pudo cargar la información');
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchChild();
  }, [fetchChild]);

  const handleGoBack = useCallback(() => router.back(), []);
  
  const handleViewHistory = useCallback(() => {
    if (child) router.push({ pathname: '/(app)/(tabs)/history', params: { childId: child.id } });
  }, [child]);

  const handleNewEvaluation = useCallback(() => {
    if (child) router.push({ pathname: '/(app)/(tabs)/evaluations/capture', params: { childId: child.id } });
  }, [child]);

  const handleEditChild = useCallback(() => {
    if (child) router.push(`/children/edit?id=${child.id}` as const);
  }, [child]);

  const handleEvalPress = useCallback((evalId: string) => {
    router.push({ pathname: '/(app)/(tabs)/history/[id]', params: { id: evalId } });
  }, []);

  const handleDelete = useCallback(async () => {
    setShowDeleteModal(false);
    setIsDeleting(true);

    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/children/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        setError(response.status === 401 ? 'Tu sesión ha expirado' : 'Error al eliminar');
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
        `Eliminar ${terminology.singular}`,
        `¿Estás seguro de eliminar a ${child?.name}? Esta acción no se puede deshacer.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: handleDelete },
        ]
      );
    }
  }, [child?.name, handleDelete, terminology.singular]);

  const isWebPlatform = Platform.OS === 'web';

  // Loading
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  // Error
  if (error || !child) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIcon}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error || 'Registro no encontrado'}</Text>
        <ActionButton label="Volver" onPress={handleGoBack} variant="secondary" />
      </View>
    );
  }

  const age = calculateAge(child.birth_date);
  const { main, label, labelFull, icon } = getGenderColors(child.gender);

  // Neumorphic Delete Modal with blur backdrop
  const renderDeleteModal = () => (
    <Modal visible={showDeleteModal} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowDeleteModal(false)} />
        <View style={[
          styles.modalContent,
          NEUMORPHISM.raised,
          isWebPlatform && WEB_NEUMORPHISM.card,
        ]}>
          <View style={styles.modalIcon}>
            <Ionicons name="warning" size={32} color={COLORS.danger} />
          </View>
          <Text style={styles.modalTitle}>Eliminar {terminology.singular}</Text>
          <Text style={styles.modalText}>
            ¿Estás seguro de eliminar a {child.name}? Esta acción no se puede deshacer.
          </Text>
          <View style={styles.modalButtons}>
            <Pressable 
              style={[
                styles.modalCancelBtn,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]} 
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </Pressable>
            <Pressable 
              style={[
                styles.modalDeleteBtn,
                NEUMORPHISM.raisedSoft,
              ]} 
              onPress={handleDelete}
            >
              <Text style={styles.modalDeleteText}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {renderDeleteModal()}
        <ScrollView contentContainerStyle={styles.webScrollContent} showsVerticalScrollIndicator={false}>
          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <BackButton label={terminology.listTitle} onPress={handleGoBack} />
              <Text style={styles.webTitle}>{child.name}</Text>
              <Text style={styles.webSubtitle}>
                Perfil del {terminology.singular} · {age} {age === 1 ? 'año' : 'años'} · {label}
              </Text>
            </View>
            <View style={styles.webHeaderActions}>
              <ActionButton label="Nueva Evaluación" onPress={handleNewEvaluation} icon="camera" size="lg" />
              <ActionButton label="Editar" onPress={handleEditChild} icon="create-outline" variant="secondary" />
            </View>
          </Animated.View>

          {/* Main Content */}
          <View style={styles.webContentGrid}>
            {/* Left Column - Profile */}
            <View style={styles.webMainColumn}>
              {/* Profile Card */}
              <View style={[
                styles.webProfileCard,
                NEUMORPHISM.raised,
                isWebPlatform && WEB_NEUMORPHISM.card,
              ]}>
                <View style={styles.webProfileHeader}>
                  <ChildAvatar gender={child.gender} size="xl" />
                  <View style={styles.webProfileInfo}>
                    <Text style={styles.webProfileName}>{child.name}</Text>
                    <Text style={styles.webProfileMeta}>{age} {age === 1 ? 'año' : 'años'} · {label}</Text>
                  </View>
                </View>
                
                <View style={styles.webProfileDetails}>
                  <View style={styles.webDetailItem}>
                    <View style={styles.webDetailIcon}>
                      <Ionicons name="calendar" size={18} color={COLORS.primary} />
                    </View>
                    <View>
                      <Text style={styles.webDetailLabel}>Fecha de nacimiento</Text>
                      <Text style={styles.webDetailValue}>{formatBirthDate(child.birth_date)}</Text>
                    </View>
                  </View>
                  <View style={styles.webDetailItem}>
                    <View style={[styles.webDetailIcon, { backgroundColor: main + '20' }]}>
                      <Ionicons name={icon} size={18} color={main} />
                    </View>
                    <View>
                      <Text style={styles.webDetailLabel}>Género</Text>
                      <Text style={[styles.webDetailValue, { color: main }]}>{labelFull}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* History Section */}
              <Pressable
                style={({ pressed }) => [
                  styles.historyBtn, 
                  pressed && styles.historyBtnPressed,
                  NEUMORPHISM.raisedSoft,
                ]}
                onPress={handleViewHistory}
              >
                <View style={styles.historyIconWrap}>
                  <Ionicons name="time" size={24} color={COLORS.white} />
                </View>
                <View style={styles.historyTextWrap}>
                  <Text style={styles.historyTitle}>Ver Historial Completo</Text>
                  <Text style={styles.historySub}>
                    {evaluations.length > 0 ? `${evaluations.length} evaluaciones realizadas` : 'Sin evaluaciones aún'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
              </Pressable>
            </View>

            {/* Right Column - Evaluations & Actions */}
            <View style={styles.webSideColumn}>
              {/* Recent Evaluations */}
              <View style={[
                styles.webSideCard,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}>
                <Text style={styles.webSideCardTitle}>Evaluaciones Recientes</Text>
                {evaluations.length > 0 ? (
                  <View style={styles.evalList}>
                    {evaluations.slice(0, 5).map((ev, i) => (
                      <EvalItem key={ev.id} evaluation={ev} onPress={() => handleEvalPress(ev.id)} delay={i * 80} />
                    ))}
                  </View>
                ) : (
                  <View style={styles.webEmptyEvals}>
                    <Ionicons name="analytics-outline" size={32} color={COLORS.gray400} />
                    <Text style={styles.webEmptyText}>No hay evaluaciones aún</Text>
                  </View>
                )}
              </View>

              {/* Danger Zone */}
              <View style={[
                styles.webSideCard, 
                { borderColor: COLORS.dangerLight },
                NEUMORPHISM.raisedSoft,
              ]}>
                <Text style={[styles.webSideCardTitle, { color: COLORS.danger }]}>Zona de peligro</Text>
                <Text style={styles.webDangerText}>
                  Eliminar este perfil borrará permanentemente todos los datos y evaluaciones asociadas.
                </Text>
                <ActionButton
                  label={`Eliminar ${terminology.singular}`}
                  onPress={confirmDelete}
                  icon="trash-outline"
                  variant="danger"
                  loading={isDeleting}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      {renderDeleteModal()}
      <View style={styles.mobileHeader}>
        <Pressable style={styles.mobileBackBtn} onPress={handleGoBack} accessibilityLabel="Volver">
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Pressable style={styles.mobileEditBtn} onPress={handleEditChild} accessibilityLabel="Editar">
          <Ionicons name="create-outline" size={22} color={COLORS.white} />
        </Pressable>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View 
          style={[
            styles.mobileCard,
            NEUMORPHISM.raised,
            isWebPlatform && WEB_NEUMORPHISM.card,
          ]} 
          entering={FadeIn.duration(400)}
        >
          {/* Profile */}
          <View style={styles.profileHeader}>
            <ChildAvatar gender={child.gender} size="lg" />
            <Text style={styles.profileName}>{child.name}</Text>
            <Text style={styles.profileMeta}>{age} {age === 1 ? 'año' : 'años'} · {label}</Text>
          </View>

          {/* Info */}
          <View style={styles.infoGrid}>
            <InfoCard icon="calendar" label="Nacimiento" value={formatBirthDate(child.birth_date)} />
            <InfoCard icon={icon} label="Género" value={labelFull} color={main} />
          </View>

          {/* History */}
          <Pressable 
            style={({ pressed }) => [
              styles.historyBtn, 
              pressed && styles.historyBtnPressed,
              NEUMORPHISM.raisedSoft,
            ]} 
            onPress={handleViewHistory}
          >
            <View style={styles.historyIconWrap}>
              <Ionicons name="time" size={24} color={COLORS.white} />
            </View>
            <View style={styles.historyTextWrap}>
              <Text style={styles.historyTitle}>Ver Historial</Text>
              <Text style={styles.historySub}>{evaluations.length} evaluaciones</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
          </Pressable>

          {/* Evals */}
          {evaluations.length > 0 && (
            <View style={styles.evalSection}>
              <Text style={styles.sectionTitle}>Evaluaciones Recientes</Text>
              <View style={styles.evalList}>
                {evaluations.slice(0, 3).map((ev, i) => (
                  <EvalItem key={ev.id} evaluation={ev} onPress={() => handleEvalPress(ev.id)} delay={i * 80} />
                ))}
              </View>
            </View>
          )}

          {/* Actions */}
          <View style={styles.actionsRow}>
            <ActionButton label="Nueva Evaluación" onPress={handleNewEvaluation} icon="camera" style={{ flex: 1 }} />
            <ActionButton label="Editar" onPress={handleEditChild} icon="create-outline" variant="secondary" style={{ flex: 1 }} />
          </View>

          <ActionButton label={`Eliminar ${terminology.singular}`} onPress={confirmDelete} icon="trash-outline" variant="danger" loading={isDeleting} style={{ marginTop: SPACING.md }} />

          <InfoTip text="Las evaluaciones son para seguimiento nutricional preventivo." style={{ marginTop: SPACING.xl }} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neumorphBg },
  centerContainer: { flex: 1, backgroundColor: COLORS.neumorphBg, justifyContent: 'center', alignItems: 'center', padding: SPACING.xxl, gap: SPACING.lg },
  loadingText: { fontSize: 14, color: COLORS.textSecondary },
  errorIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  errorText: { fontSize: 16, color: COLORS.danger, textAlign: 'center' },

  // Mobile Header
  mobileHeader: { backgroundColor: COLORS.primary, paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 60, paddingHorizontal: SPACING.xl, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, flexDirection: 'row', justifyContent: 'space-between' },
  mobileBackBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  mobileEditBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  scrollView: { flex: 1, marginTop: -32 },
  scrollContent: { paddingBottom: SPACING.xxxl },
  mobileCard: { backgroundColor: COLORS.neumorphBg, marginHorizontal: SPACING.lg, borderRadius: RADIUS.card, padding: SPACING.xxl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },

  // Web
  webContainer: { flex: 1, backgroundColor: COLORS.neumorphBg },
  webScrollContent: { flexGrow: 1, paddingHorizontal: 48, paddingVertical: 40 },
  
  // Web Page Header
  webPageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' },
  webTitleSection: { flex: 1 },
  webTitle: { fontSize: 32, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  webSubtitle: { fontSize: 16, color: COLORS.textSecondary, lineHeight: 24 },
  webHeaderActions: { flexDirection: 'row', gap: SPACING.md },

  // Web Content Grid
  webContentGrid: { flexDirection: 'row', gap: 32 },
  webMainColumn: { flex: 2 },
  webSideColumn: { flex: 1, maxWidth: 400, gap: SPACING.xl },

  // Web Profile Card
  webProfileCard: { backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.card, padding: SPACING.xxl, marginBottom: SPACING.xl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  webProfileHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xl, marginBottom: SPACING.xxl, paddingBottom: SPACING.xxl, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' },
  webProfileInfo: { flex: 1 },
  webProfileName: { fontSize: 24, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  webProfileMeta: { fontSize: 15, color: COLORS.textSecondary },
  webProfileDetails: { flexDirection: 'row', gap: SPACING.xxl },
  webDetailItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  webDetailIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  webDetailLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 2 },
  webDetailValue: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },

  // Web Side Cards
  webSideCard: { backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.card, padding: SPACING.xxl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  webSideCardTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.lg },
  webEmptyEvals: { alignItems: 'center', paddingVertical: SPACING.xxl, gap: SPACING.md },
  webEmptyText: { fontSize: 14, color: COLORS.textMuted },
  webDangerText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: SPACING.lg },

  // Profile
  profileHeader: { alignItems: 'center', marginBottom: SPACING.xxl },
  profileName: { fontSize: 24, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.xs },
  profileMeta: { fontSize: 15, color: COLORS.textSecondary },

  // Info Grid with neumorphism
  infoGrid: { flexDirection: 'row', gap: SPACING.lg, marginBottom: SPACING.xxl },
  infoCard: { flex: 1, backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.lg, padding: SPACING.xl, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  infoCardIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  infoCardLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.xs, textAlign: 'center' },
  infoCardValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, textAlign: 'center' },

  // History Button
  historyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.xxl, ...(Platform.OS === 'web' ? { cursor: 'pointer', transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)' } : {}) },
  historyBtnPressed: { backgroundColor: COLORS.primaryDark },
  historyIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginRight: SPACING.lg },
  historyTextWrap: { flex: 1 },
  historyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.white, marginBottom: 2 },
  historySub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  // Evaluations with neumorphism
  evalSection: { marginBottom: SPACING.xxl },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.lg },
  evalList: { gap: SPACING.md },
  evalItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', ...(Platform.OS === 'web' ? { cursor: 'pointer', transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)' } : {}) },
  evalItemHover: { borderColor: COLORS.primary },
  evalBadge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
  evalInfo: { flex: 1 },
  evalDate: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 2 },
  evalRisk: { fontSize: 13, fontWeight: '500' },
  evalArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },

  // Actions
  actionsRow: { flexDirection: 'row', gap: SPACING.md },

  // Neumorphic Modal with blur backdrop
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', ...(Platform.OS === 'web' ? { backdropFilter: 'blur(8px)' } : {}) },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  modalContent: { backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.card, padding: SPACING.xxl, width: '90%', maxWidth: 400, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  modalIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  modalText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: SPACING.xxl },
  modalButtons: { flexDirection: 'row', gap: SPACING.md, width: '100%' },
  modalCancelBtn: { flex: 1, paddingVertical: SPACING.md, borderRadius: RADIUS.button, backgroundColor: COLORS.neumorphBg, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  modalCancelText: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
  modalDeleteBtn: { flex: 1, paddingVertical: SPACING.md, borderRadius: RADIUS.button, backgroundColor: COLORS.danger, alignItems: 'center' },
  modalDeleteText: { fontSize: 15, fontWeight: '500', color: COLORS.white },
});
