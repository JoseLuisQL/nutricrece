import { memo, useState, useCallback } from 'react';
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
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthStore } from '@stores/authStore';
import {
  createMLModel,
  MODEL_FORMAT_EXTENSIONS,
} from '@services/mlModelService';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import type { ModelType, ModelFormat, CreateMLModelRequest } from '@/types';

const MODEL_TYPES: { value: ModelType; label: string }[] = [
  { value: 'classification', label: 'Clasificacion' },
  { value: 'detection', label: 'Deteccion' },
  { value: 'segmentation', label: 'Segmentacion' },
];

const MODEL_FORMATS: { value: ModelFormat; label: string }[] = [
  { value: 'onnx', label: 'ONNX' },
  { value: 'tflite', label: 'TensorFlow Lite' },
  { value: 'pytorch', label: 'PyTorch' },
  { value: 'tensorflow', label: 'TensorFlow' },
  { value: 'coreml', label: 'CoreML' },
  { value: 'torchscript', label: 'TorchScript' },
];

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
        <Text style={styles.headerTitle}>Nuevo Modelo</Text>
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

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

const Section = memo(function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
});

interface SelectButtonProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

const SelectButton = memo(function SelectButton({
  label,
  selected,
  onPress,
}: SelectButtonProps) {
  return (
    <Pressable
      style={[styles.selectButton, selected && styles.selectButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.selectButtonText, selected && styles.selectButtonTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
});

const webStyles = {
  card: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  section: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  fileZone: {
    boxShadow: WEB_NEUMORPHISM.pressed,
  },
  button: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  selectButton: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  selectButtonActive: {
    boxShadow: WEB_NEUMORPHISM.pressed,
  },
};

export default function NewModelScreen() {
  const { user } = useAuthStore();
  const media = useMedia();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [modelType, setModelType] = useState<ModelType>('classification');
  const [modelFormat, setModelFormat] = useState<ModelFormat>('onnx');
  const [inputWidth, setInputWidth] = useState('224');
  const [inputHeight, setInputHeight] = useState('224');
  const [inputChannels, setInputChannels] = useState('3');
  const [labels, setLabels] = useState<string[]>(['negative', 'positive']);
  const [newLabel, setNewLabel] = useState('');
  const [offlineEnabled, setOfflineEnabled] = useState(false);
  const [accuracy, setAccuracy] = useState('');
  const [precisionScore, setPrecisionScore] = useState('');
  const [recall, setRecall] = useState('');
  const [f1Score, setF1Score] = useState('');

  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    uri: string;
    size: number;
    file?: File;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePickFile = useCallback(async () => {
    try {
      const extensions = MODEL_FORMAT_EXTENSIONS[modelFormat] || ['*'];

      if (Platform.OS === 'web') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = extensions.join(',');
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (file) {
            setSelectedFile({
              name: file.name,
              uri: URL.createObjectURL(file),
              size: file.size,
              file,
            });
          }
        };
        input.click();
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: '*/*',
          copyToCacheDirectory: true,
        });

        if (!result.canceled && result.assets?.[0]) {
          const asset = result.assets[0];
          setSelectedFile({
            name: asset.name,
            uri: asset.uri,
            size: asset.size || 0,
          });
        }
      }
    } catch (_error) {
      Alert.alert('Error', 'No se pudo seleccionar el archivo');
    }
  }, [modelFormat]);

  const handleAddLabel = useCallback(() => {
    const trimmed = newLabel.trim();
    if (trimmed && !labels.includes(trimmed)) {
      setLabels([...labels, trimmed]);
      setNewLabel('');
    }
  }, [newLabel, labels]);

  const handleRemoveLabel = useCallback(
    (index: number) => {
      setLabels(labels.filter((_, i) => i !== index));
    },
    [labels]
  );

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }
    if (!version.trim()) {
      Alert.alert('Error', 'La version es requerida');
      return;
    }
    if (labels.length === 0) {
      Alert.alert('Error', 'Se requiere al menos una etiqueta');
      return;
    }
    if (!selectedFile) {
      Alert.alert('Error', 'Selecciona un archivo de modelo');
      return;
    }

    setIsSubmitting(true);

    try {
      const request: CreateMLModelRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        version: version.trim(),
        model_type: modelType,
        model_format: modelFormat,
        input_width: parseInt(inputWidth) || 224,
        input_height: parseInt(inputHeight) || 224,
        input_channels: parseInt(inputChannels) || 3,
        labels: labels.join(','),
        offline_enabled: offlineEnabled,
        accuracy: accuracy ? parseFloat(accuracy) : undefined,
        precision_score: precisionScore ? parseFloat(precisionScore) : undefined,
        recall: recall ? parseFloat(recall) : undefined,
        f1_score: f1Score ? parseFloat(f1Score) : undefined,
      };

      let file: File;
      if (Platform.OS === 'web' && selectedFile.file) {
        file = selectedFile.file;
      } else {
        const response = await fetch(selectedFile.uri);
        const blob = await response.blob();
        file = new File([blob], selectedFile.name, { type: 'application/octet-stream' });
      }

      const { error } = await createMLModel(request, file);

      if (error) {
        Alert.alert('Error', error);
      } else {
        Alert.alert('Exito', 'Modelo creado correctamente', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (_error) {
      Alert.alert('Error', 'Error al crear el modelo');
    } finally {
      setIsSubmitting(false);
    }
  }, [
    name,
    description,
    version,
    modelType,
    modelFormat,
    inputWidth,
    inputHeight,
    inputChannels,
    labels,
    offlineEnabled,
    accuracy,
    precisionScore,
    recall,
    f1Score,
    selectedFile,
  ]);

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

  const renderForm = () => (
    <>
      <Section title="Informacion Basica">
        <Text style={styles.inputLabel}>Nombre del Modelo *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej: Detector de Anemia v1"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.inputLabel}>Descripcion</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Descripcion del modelo..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.inputLabel}>Version *</Text>
        <TextInput
          style={styles.input}
          value={version}
          onChangeText={setVersion}
          placeholder="1.0.0"
          placeholderTextColor={COLORS.textMuted}
        />
      </Section>

      <Section title="Configuracion Tecnica">
        <Text style={styles.inputLabel}>Tipo de Modelo</Text>
        <View style={styles.selectGrid}>
          {MODEL_TYPES.map((type) => (
            <SelectButton
              key={type.value}
              label={type.label}
              selected={modelType === type.value}
              onPress={() => setModelType(type.value)}
            />
          ))}
        </View>

        <Text style={styles.inputLabel}>Formato del Modelo</Text>
        <View style={styles.selectGrid}>
          {MODEL_FORMATS.map((format) => (
            <SelectButton
              key={format.value}
              label={format.label}
              selected={modelFormat === format.value}
              onPress={() => {
                setModelFormat(format.value);
                setSelectedFile(null);
              }}
            />
          ))}
        </View>

        <Text style={styles.inputLabel}>Dimensiones de Entrada</Text>
        <View style={styles.dimensionsRow}>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Ancho</Text>
            <TextInput
              style={styles.input}
              value={inputWidth}
              onChangeText={setInputWidth}
              keyboardType="numeric"
              placeholder="224"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Alto</Text>
            <TextInput
              style={styles.input}
              value={inputHeight}
              onChangeText={setInputHeight}
              keyboardType="numeric"
              placeholder="224"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Canales</Text>
            <TextInput
              style={styles.input}
              value={inputChannels}
              onChangeText={setInputChannels}
              keyboardType="numeric"
              placeholder="3"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>
      </Section>

      <Section title="Etiquetas (Labels)">
        <View style={styles.labelsContainer}>
          {labels.map((label, index) => (
            <View key={index} style={styles.labelChip}>
              <Text style={styles.labelChipText}>{label}</Text>
              <Pressable
                style={styles.labelChipDelete}
                onPress={() => handleRemoveLabel(index)}
              >
                <Ionicons name="close" size={14} color={COLORS.white} />
              </Pressable>
            </View>
          ))}
        </View>
        <View style={styles.addLabelRow}>
          <TextInput
            style={[styles.input, styles.addLabelInput]}
            value={newLabel}
            onChangeText={setNewLabel}
            placeholder="Nueva etiqueta..."
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={handleAddLabel}
          />
          <Pressable style={styles.addLabelButton} onPress={handleAddLabel}>
            <Ionicons name="add" size={20} color={COLORS.white} />
          </Pressable>
        </View>
      </Section>

      <Section title="Archivo del Modelo">
        <Pressable style={styles.fileDropZone} onPress={handlePickFile}>
          {selectedFile ? (
            <View style={styles.fileSelected}>
              <Ionicons name="document" size={32} color={COLORS.primary} />
              <Text style={styles.fileName}>{selectedFile.name}</Text>
              <Text style={styles.fileSize}>
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </Text>
            </View>
          ) : (
            <View style={styles.fileEmpty}>
              <Ionicons name="cloud-upload-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.fileEmptyText}>
                Toca para seleccionar archivo
              </Text>
              <Text style={styles.fileEmptyHint}>
                Formatos: {MODEL_FORMAT_EXTENSIONS[modelFormat]?.join(', ')}
              </Text>
            </View>
          )}
        </Pressable>
      </Section>

      <Section title="Metricas (Opcional)">
        <View style={styles.metricsGrid}>
          <View style={styles.metricInput}>
            <Text style={styles.dimensionLabel}>Accuracy (%)</Text>
            <TextInput
              style={styles.input}
              value={accuracy}
              onChangeText={setAccuracy}
              keyboardType="numeric"
              placeholder="95.5"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.metricInput}>
            <Text style={styles.dimensionLabel}>Precision (%)</Text>
            <TextInput
              style={styles.input}
              value={precisionScore}
              onChangeText={setPrecisionScore}
              keyboardType="numeric"
              placeholder="94.2"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.metricInput}>
            <Text style={styles.dimensionLabel}>Recall (%)</Text>
            <TextInput
              style={styles.input}
              value={recall}
              onChangeText={setRecall}
              keyboardType="numeric"
              placeholder="93.8"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.metricInput}>
            <Text style={styles.dimensionLabel}>F1 Score (%)</Text>
            <TextInput
              style={styles.input}
              value={f1Score}
              onChangeText={setF1Score}
              keyboardType="numeric"
              placeholder="94.0"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>
      </Section>

      <Section title="Opciones">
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
            <View>
              <Text style={styles.toggleLabel}>Habilitar Modo Offline</Text>
              <Text style={styles.toggleDescription}>
                El modelo se descargara en dispositivos moviles
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.toggle,
              offlineEnabled && styles.toggleActive,
            ]}
          >
            <View
              style={[
                styles.toggleThumb,
                offlineEnabled && styles.toggleThumbActive,
              ]}
            />
          </View>
        </Pressable>
      </Section>

      <Pressable
        style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="save" size={20} color={COLORS.white} />
            <Text style={styles.submitButtonText}>Guardar Modelo</Text>
          </>
        )}
      </Pressable>
    </>
  );

  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>Agregar Nuevo Modelo</Text>
              <Text style={styles.webSubtitle}>Configura y sube un modelo de machine learning</Text>
            </View>
            <View style={styles.webHeaderActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.webSaveBtn,
                  pressed && styles.webSaveBtnPressed,
                  isSubmitting && styles.submitButtonDisabled,
                  isWeb && webStyles.button as never,
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Ionicons name="save" size={18} color={COLORS.white} />
                    <Text style={styles.webSaveBtnText}>Guardar Modelo</Text>
                  </>
                )}
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.webCancelBtn, pressed && styles.webCancelBtnPressed]}
                onPress={() => router.back()}
              >
                <Ionicons name="close-outline" size={18} color={COLORS.textSecondary} />
                <Text style={styles.webCancelBtnText}>Cancelar</Text>
              </Pressable>
            </View>
          </Animated.View>

          <View style={styles.webTwoColumnGrid}>
            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.section as never]}
              entering={FadeInDown.delay(100).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.primaryLight }]}>
                  <Ionicons name="information-circle-outline" size={22} color={COLORS.primary} />
                </View>
                <Text style={styles.webSectionTitle}>Informacion Basica</Text>
              </View>
              
              <Text style={styles.inputLabel}>Nombre del Modelo *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ej: Detector de Anemia v1"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>Descripcion</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Descripcion del modelo..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Version *</Text>
              <TextInput
                style={styles.input}
                value={version}
                onChangeText={setVersion}
                placeholder="1.0.0"
                placeholderTextColor={COLORS.textMuted}
              />

              <View style={styles.webSubsection}>
                <Text style={styles.webSubsectionTitle}>Etiquetas (Labels)</Text>
                <View style={styles.labelsContainer}>
                  {labels.map((label, index) => (
                    <View key={index} style={styles.labelChip}>
                      <Text style={styles.labelChipText}>{label}</Text>
                      <Pressable
                        style={styles.labelChipDelete}
                        onPress={() => handleRemoveLabel(index)}
                      >
                        <Ionicons name="close" size={14} color={COLORS.white} />
                      </Pressable>
                    </View>
                  ))}
                </View>
                <View style={styles.addLabelRow}>
                  <TextInput
                    style={[styles.input, styles.addLabelInput]}
                    value={newLabel}
                    onChangeText={setNewLabel}
                    placeholder="Nueva etiqueta..."
                    placeholderTextColor={COLORS.textMuted}
                    onSubmitEditing={handleAddLabel}
                  />
                  <Pressable style={styles.addLabelButton} onPress={handleAddLabel}>
                    <Ionicons name="add" size={20} color={COLORS.white} />
                  </Pressable>
                </View>
              </View>
            </Animated.View>

            <Animated.View
              style={[styles.webColumn, isWeb && webStyles.section as never]}
              entering={FadeInDown.delay(200).duration(400)}
            >
              <View style={styles.webSectionHeader}>
                <View style={[styles.webSectionIcon, { backgroundColor: COLORS.blueLight }]}>
                  <Ionicons name="settings-outline" size={22} color={COLORS.blue} />
                </View>
                <Text style={styles.webSectionTitle}>Configuracion Tecnica</Text>
              </View>

              <Text style={styles.inputLabel}>Tipo de Modelo</Text>
              <View style={styles.selectGrid}>
                {MODEL_TYPES.map((type) => (
                  <SelectButton
                    key={type.value}
                    label={type.label}
                    selected={modelType === type.value}
                    onPress={() => setModelType(type.value)}
                  />
                ))}
              </View>

              <Text style={styles.inputLabel}>Formato del Modelo</Text>
              <View style={styles.selectGrid}>
                {MODEL_FORMATS.map((format) => (
                  <SelectButton
                    key={format.value}
                    label={format.label}
                    selected={modelFormat === format.value}
                    onPress={() => {
                      setModelFormat(format.value);
                      setSelectedFile(null);
                    }}
                  />
                ))}
              </View>

              <Text style={styles.inputLabel}>Dimensiones de Entrada</Text>
              <View style={styles.dimensionsRow}>
                <View style={styles.dimensionInput}>
                  <Text style={styles.dimensionLabel}>Ancho</Text>
                  <TextInput
                    style={styles.input}
                    value={inputWidth}
                    onChangeText={setInputWidth}
                    keyboardType="numeric"
                    placeholder="224"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
                <View style={styles.dimensionInput}>
                  <Text style={styles.dimensionLabel}>Alto</Text>
                  <TextInput
                    style={styles.input}
                    value={inputHeight}
                    onChangeText={setInputHeight}
                    keyboardType="numeric"
                    placeholder="224"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
                <View style={styles.dimensionInput}>
                  <Text style={styles.dimensionLabel}>Canales</Text>
                  <TextInput
                    style={styles.input}
                    value={inputChannels}
                    onChangeText={setInputChannels}
                    keyboardType="numeric"
                    placeholder="3"
                    placeholderTextColor={COLORS.textMuted}
                  />
                </View>
              </View>

              <View style={styles.webSubsection}>
                <Pressable
                  style={styles.toggleRow}
                  onPress={() => setOfflineEnabled(!offlineEnabled)}
                >
                  <View style={styles.toggleInfo}>
                    <Ionicons name="cloud-download-outline" size={20} color={COLORS.primary} />
                    <View>
                      <Text style={styles.toggleLabel}>Habilitar Modo Offline</Text>
                      <Text style={styles.toggleDescription}>
                        El modelo se descargara en dispositivos moviles
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.toggle, offlineEnabled && styles.toggleActive]}>
                    <View style={[styles.toggleThumb, offlineEnabled && styles.toggleThumbActive]} />
                  </View>
                </Pressable>
              </View>
            </Animated.View>
          </View>

          <Animated.View
            style={[styles.webFullWidthCard, isWeb && webStyles.section as never]}
            entering={FadeInDown.delay(300).duration(400)}
          >
            <View style={styles.webSectionHeader}>
              <View style={[styles.webSectionIcon, { backgroundColor: COLORS.purpleLight }]}>
                <Ionicons name="cloud-upload-outline" size={22} color={COLORS.purple} />
              </View>
              <Text style={styles.webSectionTitle}>Archivo del Modelo</Text>
            </View>
            <Pressable
              style={[styles.fileDropZone, isWeb && webStyles.fileZone as never]}
              onPress={handlePickFile}
            >
              {selectedFile ? (
                <View style={styles.fileSelected}>
                  <Ionicons name="document" size={32} color={COLORS.primary} />
                  <Text style={styles.fileName}>{selectedFile.name}</Text>
                  <Text style={styles.fileSize}>
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </Text>
                </View>
              ) : (
                <View style={styles.fileEmpty}>
                  <Ionicons name="cloud-upload-outline" size={48} color={COLORS.textMuted} />
                  <Text style={styles.fileEmptyText}>Toca para seleccionar archivo</Text>
                  <Text style={styles.fileEmptyHint}>
                    Formatos: {MODEL_FORMAT_EXTENSIONS[modelFormat]?.join(', ')}
                  </Text>
                </View>
              )}
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[styles.webFullWidthCard, isWeb && webStyles.section as never]}
            entering={FadeInDown.delay(400).duration(400)}
          >
            <View style={styles.webSectionHeader}>
              <View style={[styles.webSectionIcon, { backgroundColor: COLORS.successLight }]}>
                <Ionicons name="analytics-outline" size={22} color={COLORS.success} />
              </View>
              <Text style={styles.webSectionTitle}>Metricas (Opcional)</Text>
            </View>
            <View style={styles.webMetricsGrid}>
              <View style={styles.webMetricInput}>
                <Text style={styles.dimensionLabel}>Accuracy (%)</Text>
                <TextInput
                  style={styles.input}
                  value={accuracy}
                  onChangeText={setAccuracy}
                  keyboardType="numeric"
                  placeholder="95.5"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={styles.webMetricInput}>
                <Text style={styles.dimensionLabel}>Precision (%)</Text>
                <TextInput
                  style={styles.input}
                  value={precisionScore}
                  onChangeText={setPrecisionScore}
                  keyboardType="numeric"
                  placeholder="94.2"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={styles.webMetricInput}>
                <Text style={styles.dimensionLabel}>Recall (%)</Text>
                <TextInput
                  style={styles.input}
                  value={recall}
                  onChangeText={setRecall}
                  keyboardType="numeric"
                  placeholder="93.8"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={styles.webMetricInput}>
                <Text style={styles.dimensionLabel}>F1 Score (%)</Text>
                <TextInput
                  style={styles.input}
                  value={f1Score}
                  onChangeText={setF1Score}
                  keyboardType="numeric"
                  placeholder="94.0"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </View>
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
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          <Text style={styles.cardTitle}>Agregar Nuevo Modelo</Text>
          <Text style={styles.cardSubtitle}>
            Configura y sube un modelo de machine learning
          </Text>
          {renderForm()}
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    ...NEUMORPHISM.pressed,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  selectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.neumorphBg,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  selectButtonActive: {
    backgroundColor: COLORS.primary,
    ...NEUMORPHISM.pressed,
  },
  selectButtonText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  selectButtonTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  dimensionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dimensionInput: {
    flex: 1,
  },
  dimensionLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  labelsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  labelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  labelChipText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
  },
  labelChipDelete: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addLabelInput: {
    flex: 1,
  },
  addLabelButton: {
    backgroundColor: COLORS.primary,
    width: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...NEUMORPHISM.raised,
  },
  fileDropZone: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
  },
  fileSelected: {
    alignItems: 'center',
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  fileSize: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  fileEmpty: {
    alignItems: 'center',
  },
  fileEmptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  fileEmptyHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricInput: {
    width: '48%',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.neumorphBg,
    padding: 16,
    borderRadius: 12,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  toggleDescription: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.border,
    padding: 3,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  toggleThumbActive: {
    marginLeft: 20,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
    marginTop: 24,
    ...NEUMORPHISM.raised,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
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
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
  },
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
  webHeaderActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  webSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  webSaveBtnPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webSaveBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  webCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCancelBtnPressed: {
    backgroundColor: COLORS.gray100,
  },
  webCancelBtnText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  webTwoColumnGrid: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  webColumn: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  webSectionIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webSubsection: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  webSubsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  webFullWidthCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webMetricsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  webMetricInput: {
    flex: 1,
  },
});
