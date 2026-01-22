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
  CaptureHeader,
} from '@components/camera';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAMERA_SIZE = SCREEN_WIDTH * 0.85;

const COLORS = {
  primary: '#0D9488',
  primaryDark: '#0B7A70',
  primaryLight: '#14B8A6',
  background: '#E8F5F3',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
};

const captureSteps = [
  { number: 1, title: 'Buena iluminacion', subtitle: 'Usa luz natural', completed: false },
  { number: 2, title: 'Mantenga la posicion', subtitle: 'No te muevas', completed: false },
  { number: 3, title: 'Imagen correcta', subtitle: 'Presiona para capturar', completed: false },
];

const completedSteps = [
  { number: 1, title: 'Buena iluminacion', subtitle: 'Usa luz natural', completed: true },
  { number: 2, title: 'Mantenga la posicion', subtitle: 'No te muevas', completed: true },
  { number: 3, title: 'Imagen correcta', subtitle: 'Presiona para capturar', completed: true },
];

// Web Step Card
interface WebStepCardProps {
  number: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  color: string;
}

const WebStepCard = memo(function WebStepCard({ number, icon, title, description, color }: WebStepCardProps) {
  return (
    <View style={styles.webStepCard}>
      <View style={[styles.webStepIconContainer, { backgroundColor: color }]}>
        <Ionicons name={icon} size={28} color={COLORS.white} />
      </View>
      <View style={styles.webStepContent}>
        <View style={styles.webStepTitleRow}>
          <Text style={styles.webStepTitle}>PASO {number}:</Text>
          <Text style={styles.webStepName}>{title}</Text>
        </View>
        <Text style={styles.webStepDescription}>{description}</Text>
      </View>
    </View>
  );
});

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
      <CaptureHeader showCameraButton={false} />
      
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Captura de la conjuntiva</Text>
      </View>

      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: imageUri }} 
          style={styles.previewImage} 
          resizeMode="cover" 
        />
      </View>

      <View style={styles.stepsContainer}>
        <StepIndicator steps={completedSteps} />
      </View>

      <View style={styles.actionsContainer}>
        <Pressable
          style={({ pressed }) => [styles.retakeButton, pressed && styles.retakeButtonPressed]}
          onPress={onRecapture}
          disabled={isLoading}
        >
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
          <Text style={styles.retakeButtonText}>Volver a capturar</Text>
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
              <Text style={styles.confirmButtonText}>Confirmar imagen</Text>
            </>
          )}
        </Pressable>
      </View>

      <Pressable style={styles.backButton} onPress={onRecapture}>
        <Ionicons name="arrow-back" size={20} color={COLORS.gray} />
        <Text style={styles.backButtonText}>Volver atras</Text>
      </Pressable>
    </View>
  );
});

export default function CaptureScreen() {
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const cameraRef = useRef<ExpoCameraView>(null);
  const media = useMedia();

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || Platform.OS === 'web') {
      router.push({
        pathname: '/(app)/(tabs)/evaluations/processing',
        params: { 
          childId,
          imageUri: 'https://images.pexels.com/photos/8089088/pexels-photo-8089088.jpeg?auto=compress&cs=tinysrgb&w=600',
        },
      } as any);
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
    } as any);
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
        <CaptureHeader showCameraButton={false} />
        <View style={styles.loadingContainer}>
          <Spinner size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando camara...</Text>
        </View>
      </View>
    );
  }

  // Permission not granted
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <CaptureHeader showCameraButton={false} />
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Permiso de Camara</Text>
          <Text style={styles.permissionText}>
            Necesitamos acceso a tu camara para capturar la imagen de la conjuntiva.
          </Text>
          <CaptureButton onPress={requestPermission} />
        </View>
      </View>
    );
  }

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {/* Left side - Camera simulation */}
        <View style={styles.webCameraSection}>
          <View style={styles.webCameraHeader}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.webCameraLogo}
              resizeMode="contain"
            />
            <Text style={styles.webCameraTitle}>Captura de la conjuntiva</Text>
          </View>
          
          <View style={styles.webCameraPlaceholder}>
            <View style={styles.webCameraFrame}>
              <Ionicons name="eye-outline" size={64} color={COLORS.primary} />
              <Text style={styles.webCameraPlaceholderText}>
                La camara se activara en tu dispositivo movil
              </Text>
            </View>
          </View>

          <View style={styles.stepsContainer}>
            <StepIndicator steps={captureSteps} />
          </View>

          <View style={styles.captureContainer}>
            <CaptureButton onPress={handleCapture} loading={isCapturing} />
          </View>
        </View>

        {/* Right side - Instructions */}
        <ScrollView 
          style={styles.webInstructionsSection}
          contentContainerStyle={styles.webInstructionsContent}
        >
          <Pressable style={styles.webBackButton} onPress={handleCancel}>
            <Ionicons name="arrow-back" size={20} color="#64748B" />
            <Text style={styles.webBackText}>Volver</Text>
          </Pressable>

          <Text style={styles.webInstructionsTitle}>
            Como capturar la imagen correctamente
          </Text>

          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.webFamilyImage}
            resizeMode="contain"
          />

          <View style={styles.webStepsContainer}>
            <WebStepCard
              number={1}
              icon="sunny"
              title="Iluminacion adecuada."
              description="Busca un lugar con luz natural indirecta. Evita sombras en el ojo."
              color="#FCD34D"
            />
            <WebStepCard
              number={2}
              icon="phone-portrait"
              title="Posicion correcta."
              description="Sosten el telefono firme y baja suavemente el parpado inferior."
              color="#60A5FA"
            />
            <WebStepCard
              number={3}
              icon="camera"
              title="Captura."
              description="Asegurate de que la guia azul se vea clara y presiona el boton."
              color="#34D399"
            />
          </View>

          <View style={styles.webMotivationalMessage}>
            <View style={styles.webMotivationalIcon}>
              <Ionicons name="heart" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.webMotivationalText}>
              Tu participacion es clave para la prevencion.{'\n'}
              Gracias por cuidar la salud de tus hijos!
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Camera with overlay
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <CaptureHeader showCameraButton={false} />

      <View style={styles.headerSection}>
        <Text style={styles.title}>Captura de la conjuntiva</Text>
        <View style={styles.cameraIcon}>
          <Ionicons name="camera" size={24} color={COLORS.white} />
        </View>
      </View>

      <View style={styles.cameraSection}>
        <View style={styles.cameraWrapper}>
          <View style={styles.cameraContainer}>
            <ExpoCameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
            />
          </View>
          <EyeOverlay />
        </View>
      </View>

      <View style={styles.stepsContainer}>
        <StepIndicator steps={captureSteps} />
      </View>

      <View style={styles.captureContainer}>
        <CaptureButton onPress={handleCapture} loading={isCapturing} />
      </View>

      <View style={styles.helpContainer}>
        <HelpSection onPress={handleHelp} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: COLORS.primary,
    marginTop: -1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
    flex: 1,
  },
  cameraIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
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
  stepsContainer: {
    marginBottom: 16,
  },
  captureContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  helpContainer: {
    marginBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 18,
    color: COLORS.gray,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 24,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.black,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: 'center',
    lineHeight: 24,
  },

  // Preview styles
  titleContainer: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: COLORS.primary,
    marginTop: -1,
  },
  imageContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
  },
  previewImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 16,
    marginBottom: 16,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 9999,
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
    paddingVertical: 16,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    gap: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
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
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginBottom: 24,
    gap: 4,
  },
  backButtonText: {
    color: COLORS.gray,
    fontSize: 14,
  },

  // Web styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webCameraSection: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
  },
  webCameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  webCameraLogo: {
    width: 120,
    height: 44,
  },
  webCameraTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webCameraPlaceholder: {
    flex: 1,
    backgroundColor: '#2D3748',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  webCameraFrame: {
    width: 280,
    height: 180,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  webCameraPlaceholderText: {
    fontSize: 14,
    color: '#A0AEC0',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  webInstructionsSection: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  webInstructionsContent: {
    padding: 40,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 32,
    alignSelf: 'flex-start',
  },
  webBackText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  webInstructionsTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 24,
    lineHeight: 36,
  },
  webFamilyImage: {
    width: 200,
    height: 180,
    borderRadius: 16,
    alignSelf: 'center',
    marginBottom: 24,
  },
  webStepsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  webStepCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  webStepIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  webStepContent: {
    flex: 1,
  },
  webStepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  webStepTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.black,
  },
  webStepName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  webStepDescription: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
  },
  webMotivationalMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  webMotivationalIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webMotivationalText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.primaryDark,
    lineHeight: 22,
    fontWeight: '500',
  },
});
