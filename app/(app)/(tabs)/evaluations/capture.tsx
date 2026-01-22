import { useState, useCallback, useRef, memo } from 'react';
import { 
  View, 
  Text, 
  Image, 
  StyleSheet, 
  Pressable, 
  Platform,
  ScrollView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView as ExpoCameraView, useCameraPermissions } from 'expo-camera';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { 
  EyeOverlay, 
  StepIndicator, 
  CaptureButton, 
  HelpSection,
} from '@components/camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAMERA_SIZE = Math.min(SCREEN_WIDTH * 0.75, 280);
const WEB_CAMERA_SIZE = 280;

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
};

const captureSteps = [
  { number: 1, title: 'Buena iluminacion', subtitle: 'Luz natural', completed: false },
  { number: 2, title: 'Mantenga posicion', subtitle: 'No te muevas', completed: false },
  { number: 3, title: 'Imagen correcta', subtitle: 'Capturar', completed: false },
];

const completedSteps = [
  { number: 1, title: 'Buena iluminacion', subtitle: 'Luz natural', completed: true },
  { number: 2, title: 'Mantenga posicion', subtitle: 'No te muevas', completed: true },
  { number: 3, title: 'Imagen correcta', subtitle: 'Capturar', completed: true },
];

// Preview Step Component
interface PreviewStepProps {
  imageUri: string;
  onRecapture: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const PreviewStep = memo(function PreviewStep({ 
  imageUri, 
  onRecapture, 
  onConfirm,
  isLoading,
}: PreviewStepProps) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButtonHeader} onPress={onRecapture}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitleSingle}>Revisar imagen</Text>

        <View style={styles.previewImageContainer}>
          <Image 
            source={{ uri: imageUri }} 
            style={styles.previewImage} 
            resizeMode="cover" 
          />
        </View>

        <View style={styles.stepsContainerCard}>
          <StepIndicator steps={completedSteps} />
        </View>

        <View style={styles.previewActions}>
          <Pressable
            style={({ pressed }) => [styles.retakeButton, pressed && styles.retakeButtonPressed]}
            onPress={onRecapture}
            disabled={isLoading}
          >
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
            <Text style={styles.retakeButtonText}>Recapturar</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.confirmButton, 
              pressed && styles.confirmButtonPressed,
              isLoading && styles.buttonDisabled,
            ]}
            onPress={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <Spinner size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color={COLORS.white} />
                <Text style={styles.confirmButtonText}>Confirmar</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
});

export default function CaptureScreen() {
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const cameraRef = useRef<ExpoCameraView>(null);
  const media = useMedia();

  const toggleFacing = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || Platform.OS === 'web') {
      router.push({
        pathname: '/(app)/(tabs)/evaluations/processing',
        params: { 
          childId,
          imageUri: 'https://images.pexels.com/photos/8089088/pexels-photo-8089088.jpeg?auto=compress&cs=tinysrgb&w=600',
        },
      } as never);
      return;
    }

    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      });
      if (photo?.uri) {
        setCapturedImageUri(photo.uri);
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
    } finally {
      setIsCapturing(false);
    }
  }, [childId]);

  const handleRecapture = useCallback(() => {
    setCapturedImageUri(null);
  }, []);

  const handleConfirm = useCallback(() => {
    setIsConfirming(true);
    router.push({
      pathname: '/(app)/(tabs)/evaluations/processing',
      params: {
        childId,
        imageUri: capturedImageUri,
      },
    } as never);
  }, [childId, capturedImageUri]);

  const handleCancel = useCallback(() => {
    router.back();
  }, []);

  const handleHelp = useCallback(() => {
    // Navigate to instructions
  }, []);

  // Preview step
  if (capturedImageUri) {
    return (
      <PreviewStep
        imageUri={capturedImageUri}
        onRecapture={handleRecapture}
        onConfirm={handleConfirm}
        isLoading={isConfirming}
      />
    );
  }

  // Loading permission
  if (!permission) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.card}>
          <View style={styles.loadingContainer}>
            <Spinner size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Cargando camara...</Text>
          </View>
        </View>
      </View>
    );
  }

  // Permission not granted
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.backButtonHeader} onPress={handleCancel}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.card}>
          <View style={styles.permissionContainer}>
            <View style={styles.permissionIconContainer}>
              <Ionicons name="camera" size={48} color={COLORS.primary} />
            </View>
            <Text style={styles.permissionTitle}>Permiso de Camara</Text>
            <Text style={styles.permissionText}>
              Necesitamos acceso a tu camara para capturar la imagen de la conjuntiva.
            </Text>
            <CaptureButton onPress={requestPermission} />
          </View>
        </View>
      </View>
    );
  }

  // Web Layout - Simplified single column
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {/* Back button */}
            <Pressable style={styles.webBackButton} onPress={handleCancel}>
              <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
              <Text style={styles.webBackText}>Volver</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.webCardTitle}>Captura de la conjuntiva</Text>
            <Text style={styles.webCardSubtitle}>
              Sigue las instrucciones para capturar la imagen correctamente
            </Text>
            
            {/* Camera placeholder with EyeOverlay */}
            <View style={styles.webCameraWrapper}>
              <View style={styles.webCameraContainer}>
                <Ionicons name="eye-outline" size={48} color={COLORS.primary} />
                <Text style={styles.webCameraPlaceholderText}>
                  La camara se activara en tu dispositivo movil
                </Text>
              </View>
              <EyeOverlay size={WEB_CAMERA_SIZE} />
            </View>

            {/* Steps inline */}
            <View style={styles.webStepsInline}>
              <View style={styles.webStepInlineItem}>
                <View style={[styles.webStepInlineIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="sunny" size={18} color="#F59E0B" />
                </View>
                <Text style={styles.webStepInlineText}>1. Iluminacion</Text>
              </View>
              <View style={styles.webStepInlineItem}>
                <View style={[styles.webStepInlineIcon, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="phone-portrait" size={18} color="#3B82F6" />
                </View>
                <Text style={styles.webStepInlineText}>2. Posicion</Text>
              </View>
              <View style={styles.webStepInlineItem}>
                <View style={[styles.webStepInlineIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                </View>
                <Text style={styles.webStepInlineText}>3. Capturar</Text>
              </View>
            </View>

            {/* Capture Button */}
            <CaptureButton onPress={handleCapture} loading={isCapturing} />

            {/* Help Section */}
            <View style={styles.webHelpContainer}>
              <HelpSection onPress={handleHelp} />
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButtonHeader} onPress={handleCancel}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Captura de la</Text>
            <Text style={styles.cardTitle}>conjuntiva</Text>
          </View>

          <Pressable style={styles.toggleCameraButton} onPress={toggleFacing}>
            <Ionicons name="camera-reverse" size={20} color={COLORS.primary} />
            <Text style={styles.toggleCameraText}>
              {facing === 'back' ? 'Usar camara frontal' : 'Usar camara trasera'}
            </Text>
          </Pressable>

          <View style={styles.cameraSection}>
            <View style={styles.cameraWrapper}>
              <View style={styles.cameraContainer}>
                <ExpoCameraView
                  ref={cameraRef}
                  style={styles.camera}
                  facing={facing}
                />
              </View>
              <EyeOverlay size={CAMERA_SIZE} />
            </View>
          </View>

          <View style={styles.stepsContainerCard}>
            <StepIndicator steps={captureSteps} />
          </View>

          <View style={styles.captureContainerCard}>
            <CaptureButton onPress={handleCapture} loading={isCapturing} />
          </View>

          <HelpSection onPress={handleHelp} />

          <View style={styles.infoNote}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Asegurate de tener buena iluminacion para mejores resultados
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButtonHeader: {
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
  logo: {
    width: 180,
    height: 70,
  },
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 32,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  cardTitleSingle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  toggleCameraButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    marginBottom: 16,
  },
  toggleCameraText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  cameraSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  cameraWrapper: {
    width: CAMERA_SIZE,
    height: CAMERA_SIZE,
    position: 'relative',
  },
  cameraContainer: {
    width: CAMERA_SIZE,
    height: CAMERA_SIZE,
    borderRadius: CAMERA_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    borderWidth: 4,
    borderColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  camera: {
    flex: 1,
  },
  stepsContainerCard: {
    marginBottom: 20,
  },
  captureContainerCard: {
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.gray,
  },
  permissionContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 16,
  },
  permissionIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 15,
    color: COLORS.gray,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    flex: 1,
  },

  // Preview styles
  previewImageContainer: {
    height: 250,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    marginBottom: 20,
  },
  previewImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  previewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    gap: 8,
  },
  retakeButtonPressed: {
    backgroundColor: COLORS.grayLight,
  },
  retakeButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    gap: 8,
  },
  confirmButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  confirmButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },

  // Web styles - Simplified
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 480,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    alignItems: 'center',
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  webBackText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
  webCardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  webCardSubtitle: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: 24,
  },
  webCameraWrapper: {
    width: WEB_CAMERA_SIZE,
    height: WEB_CAMERA_SIZE,
    position: 'relative',
    marginBottom: 24,
  },
  webCameraContainer: {
    width: WEB_CAMERA_SIZE,
    height: WEB_CAMERA_SIZE,
    borderRadius: WEB_CAMERA_SIZE / 2,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.primaryLight,
  },
  webCameraPlaceholderText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 32,
  },
  webStepsInline: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  webStepInlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  webStepInlineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStepInlineText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  webHelpContainer: {
    marginTop: 20,
    width: '100%',
  },
});
