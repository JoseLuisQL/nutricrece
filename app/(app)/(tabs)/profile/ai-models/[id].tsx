import { memo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import {
  getMLModel,
  updateMLModel,
  activateMLModel,
  deactivateMLModel,
  formatFileSize,
  MODEL_FORMAT_LABELS,
  MODEL_TYPE_LABELS,
} from '@services/mlModelService';
import type { MLModel, UpdateMLModelRequest } from '@/types';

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
        <Text style={styles.headerTitle}>Detalle Modelo</Text>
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

export default function ModelDetailScreen() {
  const { user } = useAuthStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const media = useMedia();

  const [model, setModel] = useState<MLModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [version, setVersion] = useState('');
  const [offlineEnabled, setOfflineEnabled] = useState(false);

  const fetchModel = useCallback(async () => {
    if (!id) return;

    try {
      const { data, error } = await getMLModel(id);
      if (error) {
        Alert.alert('Error', error);
        router.back();
      } else if (data) {
        setModel(data);
        setName(data.name);
        setDescription(data.description || '');
        setVersion(data.version);
        setOfflineEnabled(data.offline_enabled);
      }
    } catch {
      Alert.alert('Error', 'No se pudo cargar el modelo');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchModel();
  }, [fetchModel]);

  const handleSave = useCallback(async () => {
    if (!id) return;

    setIsSaving(true);
    try {
      const updateData: UpdateMLModelRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        version: version.trim(),
        offline_enabled: offlineEnabled,
      };

      const { data, error } = await updateMLModel(id, updateData);

      if (error) {
        Alert.alert('Error', error);
      } else if (data) {
        setModel(data);
        setIsEditing(false);
        Alert.alert('Exito', 'Modelo actualizado correctamente');
      }
    } finally {
      setIsSaving(false);
    }
  }, [id, name, description, version, offlineEnabled]);

  const handleToggleActive = useCallback(async () => {
    if (!model) return;

    const action = model.is_active ? 'desactivar' : 'activar';
    Alert.alert(
      `${model.is_active ? 'Desactivar' : 'Activar'} Modelo`,
      `¿Estas seguro de que deseas ${action} este modelo?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: model.is_active ? 'Desactivar' : 'Activar',
          style: model.is_active ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const { data, error } = model.is_active
                ? await deactivateMLModel(model.id)
                : await activateMLModel(model.id);

              if (error) {
                Alert.alert('Error', error);
              } else if (data) {
                setModel(data);
              }
            } catch {
              Alert.alert('Error', `No se pudo ${action} el modelo`);
            }
          },
        },
      ]
    );
  }, [model]);

  const handleTest = useCallback(() => {
    if (!id) return;
    router.push(`/(app)/(tabs)/profile/ai-models/test?modelId=${id}` as never);
  }, [id]);

  // Check admin access
  if (user?.role !== 'admin') {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.accessDenied}>
          <Ionicons name="lock-closed" size={64} color={COLORS.danger} />
          <Text style={styles.accessDeniedTitle}>Acceso Denegado</Text>
        </View>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  if (!model) {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.errorContainer}>
          <Ionicons name="warning-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorText}>Modelo no encontrado</Text>
        </View>
      </View>
    );
  }

  const renderContent = () => (
    <>
      {/* Status Badges */}
      <View style={styles.badgeRow}>
        <View style={[styles.badge, styles.formatBadge]}>
          <Text style={styles.formatBadgeText}>
            {MODEL_FORMAT_LABELS[model.model_format] || model.model_format.toUpperCase()}
          </Text>
        </View>
        <View style={[styles.badge, styles.typeBadge]}>
          <Text style={styles.typeBadgeText}>
            {MODEL_TYPE_LABELS[model.model_type] || model.model_type}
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
      </View>

      {/* Edit Form / Details */}
      {isEditing ? (
        <View style={styles.editForm}>
          <Text style={styles.inputLabel}>Nombre</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nombre del modelo"
          />

          <Text style={styles.inputLabel}>Descripcion</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Descripcion"
            multiline
          />

          <Text style={styles.inputLabel}>Version</Text>
          <TextInput
            style={styles.input}
            value={version}
            onChangeText={setVersion}
            placeholder="1.0.0"
          />

          <Pressable
            style={styles.toggleRow}
            onPress={() => setOfflineEnabled(!offlineEnabled)}
          >
            <View style={styles.toggleInfo}>
              <Ionicons
                name="cloud-download-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.toggleLabel}>Modo Offline</Text>
            </View>
            <View style={[styles.toggle, offlineEnabled && styles.toggleActive]}>
              <View
                style={[styles.toggleThumb, offlineEnabled && styles.toggleThumbActive]}
              />
            </View>
          </Pressable>

          <View style={styles.editButtons}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => setIsEditing(false)}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </Pressable>
            <Pressable
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <Text style={styles.saveButtonText}>Guardar</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.detailsSection}>
            <Text style={styles.detailLabel}>Nombre</Text>
            <Text style={styles.detailValue}>{model.name}</Text>

            {model.description && (
              <>
                <Text style={styles.detailLabel}>Descripcion</Text>
                <Text style={styles.detailValue}>{model.description}</Text>
              </>
            )}

            <Text style={styles.detailLabel}>Version</Text>
            <Text style={styles.detailValue}>{model.version}</Text>
          </View>

          {/* File Info */}
          <View style={styles.fileInfoCard}>
            <View style={styles.fileInfoRow}>
              <Ionicons name="document" size={20} color={COLORS.primary} />
              <View style={styles.fileInfoText}>
                <Text style={styles.fileInfoLabel}>Tamano</Text>
                <Text style={styles.fileInfoValue}>
                  {formatFileSize(model.file_size)}
                </Text>
              </View>
            </View>
            <View style={styles.fileInfoRow}>
              <Ionicons name="resize" size={20} color={COLORS.primary} />
              <View style={styles.fileInfoText}>
                <Text style={styles.fileInfoLabel}>Entrada</Text>
                <Text style={styles.fileInfoValue}>
                  {model.input_shape.width}x{model.input_shape.height}x
                  {model.input_shape.channels}
                </Text>
              </View>
            </View>
            <View style={styles.fileInfoRow}>
              <Ionicons name="pricetags" size={20} color={COLORS.primary} />
              <View style={styles.fileInfoText}>
                <Text style={styles.fileInfoLabel}>Labels</Text>
                <Text style={styles.fileInfoValue}>{model.labels.join(', ')}</Text>
              </View>
            </View>
          </View>

          {/* Metrics */}
          {(model.accuracy || model.precision_score || model.recall || model.f1_score) && (
            <View style={styles.metricsCard}>
              <Text style={styles.metricsSectionTitle}>Metricas</Text>
              <View style={styles.metricsGrid}>
                {model.accuracy !== null && (
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{model.accuracy.toFixed(1)}%</Text>
                    <Text style={styles.metricLabel}>Accuracy</Text>
                  </View>
                )}
                {model.precision_score !== null && (
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>
                      {model.precision_score.toFixed(1)}%
                    </Text>
                    <Text style={styles.metricLabel}>Precision</Text>
                  </View>
                )}
                {model.recall !== null && (
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{model.recall.toFixed(1)}%</Text>
                    <Text style={styles.metricLabel}>Recall</Text>
                  </View>
                )}
                {model.f1_score !== null && (
                  <View style={styles.metricItem}>
                    <Text style={styles.metricValue}>{model.f1_score.toFixed(1)}%</Text>
                    <Text style={styles.metricLabel}>F1</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable style={styles.editButton} onPress={() => setIsEditing(true)}>
              <Ionicons name="create-outline" size={18} color={COLORS.primary} />
              <Text style={styles.editButtonText}>Editar</Text>
            </Pressable>

            <Pressable style={styles.testButton} onPress={handleTest}>
              <Ionicons name="flask-outline" size={18} color={COLORS.blue} />
              <Text style={styles.testButtonText}>Probar</Text>
            </Pressable>

            <Pressable
              style={[
                styles.toggleActiveButton,
                model.is_active
                  ? styles.deactivateButton
                  : styles.activateButton,
              ]}
              onPress={handleToggleActive}
            >
              <Ionicons
                name={model.is_active ? 'pause-circle-outline' : 'play-circle-outline'}
                size={18}
                color={model.is_active ? COLORS.warning : COLORS.success}
              />
              <Text
                style={
                  model.is_active
                    ? styles.deactivateButtonText
                    : styles.activateButtonText
                }
              >
                {model.is_active ? 'Desactivar' : 'Activar'}
              </Text>
            </Pressable>
          </View>
        </>
      )}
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
          <View style={styles.webCard}>
            <View style={styles.webHeader}>
              <Pressable style={styles.webBackButton} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
              </Pressable>
              <View>
                <Text style={styles.webTitle}>Detalle del Modelo</Text>
                <Text style={styles.webSubtitle}>
                  Visualiza y edita la configuracion del modelo
                </Text>
              </View>
            </View>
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
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          <Text style={styles.cardTitle}>Detalle del Modelo</Text>
          <Text style={styles.cardSubtitle}>
            Visualiza y edita la configuracion del modelo
          </Text>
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
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  formatBadge: {
    backgroundColor: COLORS.blueLight,
  },
  formatBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.blue,
  },
  typeBadge: {
    backgroundColor: COLORS.purpleLight,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.purple,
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
  detailsSection: {
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 12,
  },
  detailValue: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  fileInfoCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginBottom: 20,
  },
  fileInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fileInfoText: {
    flex: 1,
  },
  fileInfoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  fileInfoValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  metricsCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  metricsSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metricItem: {
    width: '50%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  metricLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  testButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.blueLight,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  testButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.blue,
  },
  toggleActiveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  activateButton: {
    backgroundColor: COLORS.successLight,
  },
  activateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.success,
  },
  deactivateButton: {
    backgroundColor: COLORS.warningLight,
  },
  deactivateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.warning,
  },
  editForm: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.grayLight,
    padding: 14,
    borderRadius: 10,
    marginTop: 12,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.border,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.white,
  },
  toggleThumbActive: {
    marginLeft: 18,
  },
  editButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: COLORS.grayLight,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.danger,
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
    maxWidth: 700,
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
