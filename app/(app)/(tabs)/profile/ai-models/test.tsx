import { memo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@stores/authStore';
import {
  getMLModel,
  testMLModel,
  listMLModelTests,
} from '@services/mlModelService';
import type { MLModel, MLModelTest } from '@/types';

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
        <Text style={styles.headerTitle}>Probar Modelo</Text>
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

interface TestResultCardProps {
  test: MLModelTest;
}

const TestResultCard = memo(function TestResultCard({ test }: TestResultCardProps) {
  return (
    <View style={styles.testResultCard}>
      <View style={styles.testResultHeader}>
        <View style={styles.testResultMain}>
          <Text style={styles.testResultLabel}>{test.predicted_label}</Text>
          <View style={styles.confidenceBar}>
            <View
              style={[
                styles.confidenceFill,
                { width: `${test.confidence}%` },
                test.confidence > 70
                  ? styles.confidenceHigh
                  : test.confidence > 40
                  ? styles.confidenceMedium
                  : styles.confidenceLow,
              ]}
            />
          </View>
          <Text style={styles.confidenceText}>{test.confidence.toFixed(1)}%</Text>
        </View>
        {test.inference_time_ms && (
          <Text style={styles.inferenceTime}>{test.inference_time_ms}ms</Text>
        )}
      </View>
      <Text style={styles.testDate}>
        {new Date(test.created_at).toLocaleString()}
      </Text>
    </View>
  );
});

export default function TestModelScreen() {
  const { user } = useAuthStore();
  const { modelId } = useLocalSearchParams<{ modelId: string }>();
  const media = useMedia();

  const [model, setModel] = useState<MLModel | null>(null);
  const [tests, setTests] = useState<MLModelTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<MLModelTest | null>(null);

  const fetchData = useCallback(async () => {
    if (!modelId) return;

    try {
      const [modelRes, testsRes] = await Promise.all([
        getMLModel(modelId),
        listMLModelTests(modelId, 0, 10),
      ]);

      if (modelRes.data) setModel(modelRes.data);
      if (testsRes.data) setTests(testsRes.data.tests);
    } catch (_error) {
      Alert.alert('Error', 'No se pudo cargar el modelo');
    } finally {
      setIsLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePickImage = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets?.[0]) {
        setSelectedImage(result.assets[0].uri);
        setTestResult(null);
      }
    } catch (_error) {
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  }, []);

  const handleTakePhoto = useCallback(async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permisos', 'Se requiere acceso a la camara');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets?.[0]) {
        setSelectedImage(result.assets[0].uri);
        setTestResult(null);
      }
    } catch (_error) {
      Alert.alert('Error', 'No se pudo tomar la foto');
    }
  }, []);

  const handleRunTest = useCallback(async () => {
    if (!modelId || !selectedImage) return;

    setIsTesting(true);
    setTestResult(null);

    try {
      // Convert URI to blob
      const response = await fetch(selectedImage);
      const blob = await response.blob();

      const { data, error } = await testMLModel(modelId, blob);

      if (error) {
        Alert.alert('Error', error);
      } else if (data) {
        setTestResult(data);
        setTests((prev) => [data, ...prev]);
      }
    } catch (_error) {
      Alert.alert('Error', 'Error al ejecutar la inferencia');
    } finally {
      setIsTesting(false);
    }
  }, [modelId, selectedImage]);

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

  const renderContent = () => (
    <>
      {/* Model Info */}
      {model && (
        <View style={styles.modelInfo}>
          <Text style={styles.modelName}>{model.name}</Text>
          <Text style={styles.modelVersion}>v{model.version}</Text>
        </View>
      )}

      {/* Image Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Imagen de Prueba</Text>

        {selectedImage ? (
          <View style={styles.selectedImageContainer}>
            <Image source={{ uri: selectedImage }} style={styles.selectedImage} />
            <Pressable
              style={styles.changeImageButton}
              onPress={() => setSelectedImage(null)}
            >
              <Ionicons name="close-circle" size={28} color={COLORS.danger} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.imagePickerButtons}>
            <Pressable style={styles.pickerButton} onPress={handlePickImage}>
              <Ionicons name="images-outline" size={32} color={COLORS.primary} />
              <Text style={styles.pickerButtonText}>Galeria</Text>
            </Pressable>
            {Platform.OS !== 'web' && (
              <Pressable style={styles.pickerButton} onPress={handleTakePhoto}>
                <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
                <Text style={styles.pickerButtonText}>Camara</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Run Test Button */}
      <Pressable
        style={[
          styles.runTestButton,
          (!selectedImage || isTesting) && styles.runTestButtonDisabled,
        ]}
        onPress={handleRunTest}
        disabled={!selectedImage || isTesting}
      >
        {isTesting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="flask" size={20} color={COLORS.white} />
            <Text style={styles.runTestButtonText}>Ejecutar Inferencia</Text>
          </>
        )}
      </Pressable>

      {/* Test Result */}
      {testResult && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resultado</Text>
          <View style={styles.resultCard}>
            <View style={styles.resultMain}>
              <Text style={styles.resultLabel}>{testResult.predicted_label}</Text>
              <Text style={styles.resultConfidence}>
                {testResult.confidence.toFixed(1)}% confianza
              </Text>
            </View>

            {testResult.inference_time_ms && (
              <View style={styles.resultMeta}>
                <Ionicons name="time-outline" size={16} color={COLORS.textMuted} />
                <Text style={styles.resultMetaText}>
                  {testResult.inference_time_ms}ms
                </Text>
              </View>
            )}

            {/* All Predictions */}
            <View style={styles.allPredictions}>
              <Text style={styles.allPredictionsTitle}>Todas las predicciones</Text>
              {testResult.all_predictions.map((pred, index) => (
                <View key={index} style={styles.predictionRow}>
                  <Text style={styles.predictionLabel}>{pred.label}</Text>
                  <View style={styles.predictionBarContainer}>
                    <View
                      style={[
                        styles.predictionBar,
                        { width: `${pred.confidence}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.predictionValue}>
                    {pred.confidence.toFixed(1)}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Test History */}
      {tests.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historial de Tests</Text>
          <View style={styles.testsList}>
            {tests.map((test) => (
              <TestResultCard key={test.id} test={test} />
            ))}
          </View>
        </View>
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
                <Text style={styles.webTitle}>Probar Modelo</Text>
                <Text style={styles.webSubtitle}>
                  Ejecuta inferencias para verificar el funcionamiento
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
          <Text style={styles.cardTitle}>Probar Modelo</Text>
          <Text style={styles.cardSubtitle}>
            Ejecuta inferencias para verificar el funcionamiento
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
  modelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
    padding: 12,
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modelVersion: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  imagePickerButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  pickerButton: {
    flex: 1,
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    gap: 8,
  },
  pickerButtonText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  selectedImageContainer: {
    position: 'relative',
  },
  selectedImage: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: COLORS.grayLight,
  },
  changeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: COLORS.white,
    borderRadius: 16,
  },
  runTestButton: {
    backgroundColor: COLORS.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 24,
  },
  runTestButtonDisabled: {
    opacity: 0.5,
  },
  runTestButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  resultCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
  },
  resultMain: {
    alignItems: 'center',
    marginBottom: 16,
  },
  resultLabel: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textTransform: 'uppercase',
  },
  resultConfidence: {
    fontSize: 16,
    color: COLORS.success,
    fontWeight: '600',
    marginTop: 4,
  },
  resultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 16,
  },
  resultMetaText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  allPredictions: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 16,
  },
  allPredictionsTitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  predictionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  predictionLabel: {
    width: 80,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  predictionBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  predictionBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  predictionValue: {
    width: 50,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'right',
  },
  testsList: {
    gap: 12,
  },
  testResultCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    padding: 12,
  },
  testResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  testResultMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testResultLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  confidenceBar: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 3,
  },
  confidenceHigh: {
    backgroundColor: COLORS.success,
  },
  confidenceMedium: {
    backgroundColor: COLORS.warning,
  },
  confidenceLow: {
    backgroundColor: COLORS.danger,
  },
  confidenceText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    width: 45,
    textAlign: 'right',
  },
  inferenceTime: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  testDate: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
