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
import type { MLModel } from '@/types';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  blue: '#3B82F6',
  blueLight: '#DBEAFE',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
};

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

  // Check admin access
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

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
        >
          <View style={styles.webCard}>
            <View style={styles.webHeader}>
              <Pressable style={styles.webBackButton} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
              </Pressable>
              <View>
                <Text style={styles.webTitle}>Gestion de Modelos IA</Text>
                <Text style={styles.webSubtitle}>
                  Configura y administra los modelos de machine learning
                </Text>
              </View>
            </View>

            <Pressable style={styles.addButton} onPress={handleAddModel}>
              <Ionicons name="add-circle" size={20} color={COLORS.white} />
              <Text style={styles.addButtonText}>Agregar Modelo</Text>
            </Pressable>

            {renderContent()}
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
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
    backgroundColor: COLORS.primaryLight,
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
    borderRadius: 12,
    gap: 8,
    marginBottom: 20,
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
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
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
    borderRadius: 8,
    gap: 4,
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
    borderRadius: 8,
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
    maxWidth: 800,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 24,
  },
  webBackButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
