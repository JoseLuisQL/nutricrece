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
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { getChildTerminology } from '@utils/childTerminology';
import { 
  EyeOverlay, 
  StepIndicator, 
  CaptureButton, 
  HelpSection,
} from '@components/camera';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  ActionButton,
  InfoTip,
} from '@components/children';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAMERA_SIZE = Math.min(SCREEN_WIDTH * 0.75, 280);
const WEB_CAMERA_SIZE = 300;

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

// Step Indicator Card for Web with neumorphism
interface StepIndicatorCardProps {
  number: number;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
  isActive?: boolean;
}

const StepIndicatorCard = memo(function StepIndicatorCard({ 
  number, 
  title, 
  icon, 
  color, 
  bgColor,
  isActive = false,
}: StepIndicatorCardProps) {
  const isWebPlatform = Platform.OS === 'web';
  return (
    <View style={[
      styles.webStepCard,
      !isActive && NEUMORPHISM.raisedSoft,
      isActive && styles.webStepCardActive,
      isWebPlatform && (isActive ? {} : WEB_NEUMORPHISM.raisedSoft),
    ]}>
      <View style={[styles.webStepIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.webStepContent}>
        <Text style={styles.webStepNumber}>Paso {number}</Text>
        <Text style={styles.webStepTitle}>{title}</Text>
      </View>
    </View>
  );
});

// Preview Step Component with neumorphism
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
  const [isRecapturePressed, setIsRecapturePressed] = useState(false);
  const [isConfirmPressed, setIsConfirmPressed] = useState(false);
  const isWebPlatform = Platform.OS === 'web';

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

      {/* Card with neumorphism */}
      <View style={[
        styles.card,
        NEUMORPHISM.raised,
        isWebPlatform && WEB_NEUMORPHISM.card,
      ]}>
        <Text style={styles.cardTitleSingle}>Revisar imagen</Text>

        <View style={[styles.previewImageContainer, NEUMORPHISM.pressed]}>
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
            style={[
              styles.retakeButton,
              !isRecapturePressed && NEUMORPHISM.raisedSoft,
              isRecapturePressed && NEUMORPHISM.pressed,
              isWebPlatform && (isRecapturePressed ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
            ]}
            onPress={onRecapture}
            onPressIn={() => setIsRecapturePressed(true)}
            onPressOut={() => setIsRecapturePressed(false)}
            disabled={isLoading}
          >
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
            <Text style={styles.retakeButtonText}>Recapturar</Text>
          </Pressable>

          <Pressable
            style={[
              styles.confirmButton,
              !isConfirmPressed && NEUMORPHISM.raised,
              isConfirmPressed && NEUMORPHISM.pressed,
              isWebPlatform && (isConfirmPressed ? {} : WEB_NEUMORPHISM.raised),
              isLoading && styles.buttonDisabled,
            ]}
            onPress={onConfirm}
            onPressIn={() => setIsConfirmPressed(true)}
            onPressOut={() => setIsConfirmPressed(false)}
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
  const { user } = useAuthStore();
  const terminology = getChildTerminology(user?.role);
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

  const isWebPlatform = Platform.OS === 'web';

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
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando cámara...</Text>
      </View>
    );
  }

  // Permission not granted with neumorphism
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <View style={[
          styles.permissionCard,
          NEUMORPHISM.raised,
          isWebPlatform && WEB_NEUMORPHISM.card,
        ]}>
          <View style={[styles.permissionIconContainer, NEUMORPHISM.raisedSoft]}>
            <Ionicons name="camera" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.permissionTitle}>Permiso de Cámara</Text>
          <Text style={styles.permissionText}>
            Necesitamos acceso a tu cámara para capturar la imagen de la conjuntiva.
          </Text>
          <ActionButton label="Permitir Acceso" onPress={requestPermission} />
        </View>
      </View>
    );
  }

  // Web Layout with neumorphism
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Breadcrumb */}
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable style={styles.webBreadcrumb} onPress={handleCancel}>
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.webBreadcrumbText}>Evaluaciones</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.textMuted} />
              <Text style={styles.webBreadcrumbCurrent}>Captura de imagen</Text>
            </Pressable>
          </Animated.View>

          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>Captura de la Conjuntiva</Text>
              <Text style={styles.webSubtitle}>
                Sigue las instrucciones para capturar la imagen correctamente y obtener resultados precisos
              </Text>
            </View>
          </Animated.View>

          {/* Main Content - Two Columns */}
          <View style={styles.webMainContent}>
            {/* Left Column - Camera Area */}
            <Animated.View style={styles.webCameraColumn} entering={FadeInDown.delay(100).duration(400)}>
              <View style={[
                styles.webCameraCard,
                NEUMORPHISM.raised,
                isWebPlatform && WEB_NEUMORPHISM.card,
              ]}>
                <Text style={styles.webCameraCardTitle}>Área de captura</Text>
                
                {/* Camera placeholder with EyeOverlay */}
                <View style={styles.webCameraWrapper}>
                  <View style={[styles.webCameraContainer, NEUMORPHISM.pressed]}>
                    <Ionicons name="eye-outline" size={56} color={COLORS.primary} />
                    <Text style={styles.webCameraPlaceholderText}>
                      La cámara se activará en tu dispositivo móvil
                    </Text>
                  </View>
                  <EyeOverlay size={WEB_CAMERA_SIZE} />
                </View>

                {/* Capture Button */}
                <View style={styles.webCaptureButtonContainer}>
                  <CaptureButton onPress={handleCapture} loading={isCapturing} />
                </View>
              </View>
            </Animated.View>

            {/* Right Column - Instructions */}
            <Animated.View style={styles.webInstructionsColumn} entering={FadeInDown.delay(200).duration(400)}>
              {/* Steps Card */}
              <View style={[
                styles.webInstructionsCard,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}>
                <Text style={styles.webInstructionsTitle}>Instrucciones</Text>
                <Text style={styles.webInstructionsSubtitle}>
                  Sigue estos pasos para una captura exitosa
                </Text>

                <View style={styles.webStepsContainer}>
                  <StepIndicatorCard
                    number={1}
                    title="Buena iluminación"
                    icon="sunny"
                    color="#F59E0B"
                    bgColor="#FEF3C7"
                    isActive
                  />
                  <StepIndicatorCard
                    number={2}
                    title="Mantén la posición"
                    icon="phone-portrait"
                    color="#3B82F6"
                    bgColor="#DBEAFE"
                  />
                  <StepIndicatorCard
                    number={3}
                    title="Captura la imagen"
                    icon="checkmark-circle"
                    color="#10B981"
                    bgColor="#D1FAE5"
                  />
                </View>
              </View>

              {/* Tips Card */}
              <View style={[
                styles.webTipsCard,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}>
                <View style={styles.webTipsHeader}>
                  <View style={[styles.webTipsIconContainer, NEUMORPHISM.raised]}>
                    <Ionicons name="bulb" size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.webTipsTitle}>Consejos</Text>
                </View>
                <View style={styles.webTipsList}>
                  <View style={styles.webTipItem}>
                    <Ionicons name="checkmark" size={16} color={COLORS.success} />
                    <Text style={styles.webTipText}>Usa luz natural o buena iluminación</Text>
                  </View>
                  <View style={styles.webTipItem}>
                    <Ionicons name="checkmark" size={16} color={COLORS.success} />
                    <Text style={styles.webTipText}>
                      {terminology.isParent ? 'Tu hijo/a debe mirar hacia arriba' : 'El niño/a debe mirar hacia arriba'}
                    </Text>
                  </View>
                  <View style={styles.webTipItem}>
                    <Ionicons name="checkmark" size={16} color={COLORS.success} />
                    <Text style={styles.webTipText}>Mantén el teléfono estable</Text>
                  </View>
                  <View style={styles.webTipItem}>
                    <Ionicons name="checkmark" size={16} color={COLORS.success} />
                    <Text style={styles.webTipText}>Centra el ojo en el círculo guía</Text>
                  </View>
                </View>
              </View>

              {/* Help Section */}
              <HelpSection onPress={handleHelp} />
            </Animated.View>
          </View>

          {/* Info Tip */}
          <InfoTip 
            text="Asegúrate de tener buena iluminación para obtener mejores resultados. La imagen debe mostrar claramente la conjuntiva (parte blanca del ojo)."
            style={{ marginTop: SPACING.xl }}
          />
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout with neumorphism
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
        <View style={[
          styles.card,
          NEUMORPHISM.raised,
          isWebPlatform && WEB_NEUMORPHISM.card,
        ]}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Captura de la</Text>
            <Text style={styles.cardTitle}>conjuntiva</Text>
          </View>

          <Pressable style={styles.toggleCameraButton} onPress={toggleFacing}>
            <Ionicons name="camera-reverse" size={20} color={COLORS.primary} />
            <Text style={styles.toggleCameraText}>
              {facing === 'back' ? 'Usar cámara frontal' : 'Usar cámara trasera'}
            </Text>
          </Pressable>

          <View style={styles.cameraSection}>
            <View style={styles.cameraWrapper}>
              <View style={[styles.cameraContainer, NEUMORPHISM.pressed]}>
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

          <View style={[styles.infoNote, NEUMORPHISM.raisedSoft]}>
            <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>
              Asegúrate de tener buena iluminación para mejores resultados
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xxl,
    gap: SPACING.lg,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Permission styles with neumorphism
  permissionCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxxl,
    alignItems: 'center',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  permissionIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  permissionText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
    maxWidth: 280,
  },

  // Header - Mobile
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

  // Card - Mobile with neumorphism
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: RADIUS.card,
    padding: SPACING.xl,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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

  // Camera Section - Mobile with neumorphism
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
    borderColor: 'rgba(255,255,255,0.8)',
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

  // Info Note with neumorphism
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    flex: 1,
  },

  // Preview styles with neumorphism
  previewImageContainer: {
    height: 250,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.neumorphBg,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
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
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.primary,
    gap: 8,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  confirmButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },

  // Web styles with neumorphism
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
  },

  // Web Breadcrumb
  webBreadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.xl,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  webBreadcrumbText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  webBreadcrumbCurrent: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },

  // Web Page Header
  webPageHeader: {
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  webTitleSection: {
    flex: 1,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
    maxWidth: 600,
  },

  // Web Main Content - Two Columns
  webMainContent: {
    flexDirection: 'row',
    gap: 32,
  },
  webCameraColumn: {
    flex: 1,
    maxWidth: 500,
  },
  webInstructionsColumn: {
    flex: 1,
    maxWidth: 400,
    gap: SPACING.xl,
  },

  // Web Camera Card with neumorphism
  webCameraCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCameraCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xl,
  },
  webCameraWrapper: {
    width: WEB_CAMERA_SIZE,
    height: WEB_CAMERA_SIZE,
    position: 'relative',
    marginBottom: SPACING.xl,
  },
  webCameraContainer: {
    width: WEB_CAMERA_SIZE,
    height: WEB_CAMERA_SIZE,
    borderRadius: WEB_CAMERA_SIZE / 2,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCameraPlaceholderText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 32,
  },
  webCaptureButtonContainer: {
    marginTop: SPACING.md,
  },

  // Web Instructions Card with neumorphism
  webInstructionsCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webInstructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webInstructionsSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  webStepsContainer: {
    gap: SPACING.md,
  },
  webStepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webStepCardActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  webStepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  webStepContent: {
    flex: 1,
  },
  webStepNumber: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
    marginBottom: 2,
  },
  webStepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },

  // Web Tips Card with neumorphism
  webTipsCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webTipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  webTipsIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webTipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webTipsList: {
    gap: SPACING.md,
  },
  webTipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  webTipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
