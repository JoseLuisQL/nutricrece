import { memo, useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import {
  listMLModels,
  activateMLModel,
  deactivateMLModel,
  deleteMLModel,
  formatFileSize,
  MODEL_FORMAT_LABELS,
} from '@services/mlModelService';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import type { MLModel } from '@/types';

const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Modelos IA</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      <Image
        source={require('../../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

interface ModelCardProps {
  model: MLModel;
  onActivate: (id: string) => void;
  onDeactivate: (id: string) => void;
  onTest: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  isLoading: boolean;
}

const ModelCard = memo(function ModelCard({
  model,
  onActivate,
  onDeactivate,
  onTest,
  onEdit,
  onDelete,
  isLoading,
}: ModelCardProps) {
  return (
    <Animated.View style={styles.modelCard} entering={FadeInDown.duration(300)}>
      <View style={styles.modelHeader}>
        <View style={styles.modelTitleRow}>
          <Text style={styles.modelName}>{model.name}</Text>
          <Text style={styles.modelVersion}>v{model.version}</Text>
        </View>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, styles.formatBadge]}>
            <Text style={styles.formatBadgeText}>
              {MODEL_FORMAT_LABELS[model.model_format] || model.model_format.toUpperCase()}
            </Text>
          </View>
          {model.is_active ? (
            <View style={[styles.badge, styles.activeBadge]}>
              <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
              <Text style={styles.activeBadgeText}>Activo</Text>
            </View>
          ) : (
            <View style={[styles.badge, styles.inactiveBadge]}>
              <Text style={styles.inactiveBadgeText}>Inactivo</Text>
            </View>
          )}
          {model.offline_enabled && (
            <View style={[styles.badge, styles.offlineBadge]}>
              <Ionicons name="cloud-download-outline" size={12} color={COLORS.purple} />
              <Text style={styles.offlineBadgeText}>Offline</Text>
            </View>
          )}
        </View>
      </View>

      {model.description && (
        <Text style={styles.modelDescription} numberOfLines={2}>
          {model.description}
        </Text>
      )}

      <View style={styles.modelStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Tamano</Text>
          <Text style={styles.statValue}>{formatFileSize(model.file_size)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Entrada</Text>
          <Text style={styles.statValue}>
            {model.input_shape.width}x{model.input_shape.height}
          </Text>
        </View>
        {model.accuracy !== null && (
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Accuracy</Text>
            <Text style={styles.statValue}>{model.accuracy.toFixed(1)}%</Text>
          </View>
        )}
        {model.test_results && (
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Tests</Text>
            <Text style={styles.statValue}>{model.test_results.samples_tested}</Text>
          </View>
        )}
      </View>

      <View style={styles.modelActions}>
        {model.is_active ? (
          <Pressable
            style={[styles.actionButton, styles.deactivateButton]}
            onPress={() => onDeactivate(model.id)}
            disabled={isLoading}
          >
            <Ionicons name="pause-circle-outline" size={16} color={COLORS.warning} />
            <Text style={styles.deactivateButtonText}>Desactivar</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.actionButton, styles.activateButton]}
            onPress={() => onActivate(model.id)}
            disabled={isLoading}
          >
            <Ionicons name="play-circle-outline" size={16} color={COLORS.success} />
            <Text style={styles.activateButtonText}>Activar</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.actionButton, styles.testButton]}
          onPress={() => onTest(model.id)}
        >
          <Ionicons name="flask-outline" size={16} color={COLORS.blue} />
          <Text style={styles.testButtonText}>Probar</Text>
        </Pressable>

        <Pressable
          style={[styles.actionButton, styles.editButton]}
          onPress={() => onEdit(model.id)}
        >
          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
        </Pressable>

        <Pressable
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => onDelete(model.id)}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
        </Pressable>
      </View>
    </Animated.View>
  );
});

const EmptyState = memo(function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="cube-outline" size={64} color={COLORS.textMuted} />
      <Text style={styles.emptyTitle}>No hay modelos configurados</Text>
      <Text style={styles.emptySubtitle}>
        Agrega un modelo de IA para comenzar a realizar evaluaciones reales
      </Text>
    </View>
  );
});

const webStyles = {
  card: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  statCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  section: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  modelCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  button: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
};

export default function AIModelsListScreen() {
  const { user } = useAuthStore();
  const media = useMedia();

  const [models, setModels] = useState<MLModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchModels = useCallback(async () => {
    try {
      const { data, error } = await listMLModels(0, 50);
      if (error) {
        setError(error);
      } else if (data) {
        setModels(data.models);
        setError(null);
      }
    } catch (_err) {
      setError('Error al cargar los modelos');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchModels();
  }, [fetchModels]);

  const handleActivate = useCallback(
    async (modelId: string) => {
      setActionLoading(true);
      try {
        const { error } = await activateMLModel(modelId);
        if (error) {
          Alert.alert('Error', error);
        } else {
          fetchModels();
        }
      } finally {
        setActionLoading(false);
      }
    },
    [fetchModels]
  );

  const handleDeactivate = useCallback(
    async (modelId: string) => {
      Alert.alert(
        'Desactivar Modelo',
        'Al desactivar este modelo, las evaluaciones usaran el modo simulacion (solo en desarrollo). ¿Continuar?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desactivar',
            style: 'destructive',
            onPress: async () => {
              setActionLoading(true);
              try {
                const { error } = await deactivateMLModel(modelId);
                if (error) {
                  Alert.alert('Error', error);
                } else {
                  fetchModels();
                }
              } finally {
                setActionLoading(false);
              }
            },
          },
        ]
      );
    },
    [fetchModels]
  );

  const handleTest = useCallback((modelId: string) => {
    router.push(`/(app)/(tabs)/profile/ai-models/test?modelId=${modelId}` as never);
  }, []);

  const handleEdit = useCallback((modelId: string) => {
    router.push(`/(app)/(tabs)/profile/ai-models/${modelId}` as never);
  }, []);

  const handleDelete = useCallback(
    async (modelId: string) => {
      Alert.alert(
        'Eliminar Modelo',
        '¿Estas seguro de que deseas eliminar este modelo? Esta accion no se puede deshacer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: async () => {
              setActionLoading(true);
              try {
                const { error } = await deleteMLModel(modelId);
                if (error) {
                  Alert.alert('Error', error);
                } else {
                  fetchModels();
                }
              } finally {
                setActionLoading(false);
              }
            },
          },
        ]
      );
    },
    [fetchModels]
  );

  const handleAddModel = useCallback(() => {
    router.push('/(app)/(tabs)/profile/ai-models/new' as never);
  }, []);

  if (user?.role !== 'admin') {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.accessDenied}>
          <Ionicons name="lock-closed" size={64} color={COLORS.danger} />
          <Text style={styles.accessDeniedTitle}>Acceso Denegado</Text>
          <Text style={styles.accessDeniedText}>
            Solo los administradores pueden acceder a esta seccion.
          </Text>
        </View>
      </View>
    );
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando modelos...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="warning-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      );
    }

    if (models.length === 0) {
      return <EmptyState />;
    }

    return (
      <View style={styles.modelsList}>
        {models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            onActivate={handleActivate}
            onDeactivate={handleDeactivate}
            onTest={handleTest}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isLoading={actionLoading}
          />
        ))}
      </View>
    );
  };

  if (isWeb && media.gtMd) {
    const activeModels = models.filter((m) => m.is_active).length;
    const offlineModels = models.filter((m) => m.offline_enabled).length;

    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
        >
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Gestion de Modelos IA</Text>
              <Text style={styles.webSubtitle}>Configura y administra los modelos de machine learning</Text>
            </View>
            <View style={styles.webHeaderActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.webAddBtn,
                  pressed && styles.webAddBtnPressed,
                  isWeb && webStyles.button as never,
                ]}
                onPress={handleAddModel}
              >
                <Ionicons name="add-circle" size={20} color={COLORS.white} />
                <Text style={styles.webAddBtnText}>Nuevo Modelo</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.webCancelBtn, pressed && styles.webCancelBtnPressed]}
                onPress={() => router.back()}
              >
                <Ionicons name="arrow-back-outline" size={18} color={COLORS.textSecondary} />
                <Text style={styles.webCancelBtnText}>Volver</Text>
              </Pressable>
            </View>
          </Animated.View>

          <Animated.View style={styles.webStatsRow} entering={FadeInDown.delay(100).duration(400)}>
            <View style={[styles.webStatCard, isWeb && webStyles.statCard as never]}>
              <View style={[styles.webStatIcon, { backgroundColor: COLORS.blueLight }]}>
                <Ionicons name="cube-outline" size={24} color={COLORS.blue} />
              </View>
              <View>
                <Text style={styles.webStatValue}>{models.length}</Text>
                <Text style={styles.webStatLabel}>Total Modelos</Text>
              </View>
            </View>
            <View style={[styles.webStatCard, isWeb && webStyles.statCard as never]}>
              <View style={[styles.webStatIcon, { backgroundColor: COLORS.successLight }]}>
                <Ionicons name="checkmark-circle-outline" size={24} color={COLORS.success} />
              </View>
              <View>
                <Text style={styles.webStatValue}>{activeModels}</Text>
                <Text style={styles.webStatLabel}>Activos</Text>
              </View>
            </View>
            <View style={[styles.webStatCard, isWeb && webStyles.statCard as never]}>
              <View style={[styles.webStatIcon, { backgroundColor: COLORS.purpleLight }]}>
                <Ionicons name="cloud-download-outline" size={24} color={COLORS.purple} />
              </View>
              <View>
                <Text style={styles.webStatValue}>{offlineModels}</Text>
                <Text style={styles.webStatLabel}>Offline</Text>
              </View>
            </View>
          </Animated.View>

          <Animated.View
            style={[styles.webModelsSection, isWeb && webStyles.section as never]}
            entering={FadeInDown.delay(200).duration(400)}
          >
            <View style={styles.webSectionHeader}>
              <View style={[styles.webSectionIcon, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="hardware-chip-outline" size={22} color={COLORS.primary} />
              </View>
              <Text style={styles.webSectionTitle}>Modelos Configurados</Text>
            </View>
            {renderContent()}
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          <Text style={styles.cardTitle}>Gestion de Modelos IA</Text>
          <Text style={styles.cardSubtitle}>
            Configura y administra los modelos de machine learning
          </Text>

          <Pressable style={styles.addButton} onPress={handleAddModel}>
            <Ionicons name="add-circle" size={20} color={COLORS.white} />
            <Text style={styles.addButtonText}>Agregar Modelo</Text>
          </Pressable>

          {renderContent()}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
  headerPlaceholder: {
    width: 40,
  },
  logo: {
    width: 140,
    height: 50,
  },
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    ...NEUMORPHISM.raised,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    marginBottom: 20,
    ...NEUMORPHISM.raised,
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  modelsList: {
    gap: 16,
  },
  modelCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 16,
    padding: 16,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  modelHeader: {
    marginBottom: 8,
  },
  modelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  modelName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modelVersion: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  formatBadge: {
    backgroundColor: COLORS.blueLight,
  },
  formatBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.blue,
  },
  activeBadge: {
    backgroundColor: COLORS.successLight,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.success,
  },
  inactiveBadge: {
    backgroundColor: COLORS.border,
  },
  inactiveBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  offlineBadge: {
    backgroundColor: COLORS.purpleLight,
  },
  offlineBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.purple,
  },
  modelDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  modelStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 16,
  },
  statItem: {},
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modelActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
    ...NEUMORPHISM.raisedSoft,
  },
  activateButton: {
    backgroundColor: COLORS.successLight,
    flex: 1,
    justifyContent: 'center',
  },
  activateButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.success,
  },
  deactivateButton: {
    backgroundColor: COLORS.warningLight,
    flex: 1,
    justifyContent: 'center',
  },
  deactivateButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.warning,
  },
  testButton: {
    backgroundColor: COLORS.blueLight,
  },
  testButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.blue,
  },
  editButton: {
    backgroundColor: COLORS.primaryLight,
  },
  deleteButton: {
    backgroundColor: COLORS.dangerLight,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.danger,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    ...NEUMORPHISM.raised,
  },
  retryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  accessDenied: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  accessDeniedTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.danger,
  },
  accessDeniedText: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    padding: SPACING.xl,
    paddingBottom: 48,
  },
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  webHeaderActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  webAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  webAddBtnPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webAddBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  webCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCancelBtnPressed: {
    backgroundColor: COLORS.border,
  },
  webCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  webStatsRow: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  webStatCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webStatIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStatValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webStatLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  webModelsSection: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  webSectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
});
