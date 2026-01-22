import { useState, useCallback, memo } from 'react';
import { 
  View, 
  Text, 
  Image, 
  StyleSheet, 
  Pressable, 
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, CaptureGuide } from '@components/camera';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
};

// Step Card for Web
interface WebStepCardProps {
  number: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

const WebStepCard = memo(function WebStepCard({ number, icon, title, description }: WebStepCardProps) {
  return (
    <View style={styles.webStepCard}>
      <View style={styles.webStepIconContainer}>
        <Ionicons name={icon} size={28} color={COLORS.primary} />
      </View>
      <View style={styles.webStepContent}>
        <Text style={styles.webStepTitle}>PASO {number}:</Text>
        <Text style={styles.webStepName}>{title}</Text>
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
    <View style={styles.previewContainer}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.previewHeader}>
        <Image
          source={require('../../../../assets/images/logo.png')}
          style={styles.previewLogo}
          resizeMode="contain"
        />
        <Text style={styles.previewHeaderTitle}>Revisar imagen</Text>
      </View>

      {/* Image */}
      <View style={styles.previewImageContainer}>
        <Image 
          source={{ uri: imageUri }} 
          style={styles.previewImage} 
          resizeMode="contain" 
        />
      </View>

      {/* Message */}
      <View style={styles.previewMessage}>
        <Ionicons name="checkmark-circle" size={22} color="#22c55e" />
        <Text style={styles.previewMessageText}>
          Revisa que la imagen sea clara y el ojo este bien visible.
        </Text>
      </View>

      {/* Buttons */}
      <View style={styles.previewButtons}>
        <Pressable
          style={({ pressed }) => [styles.recaptureButton, pressed && styles.recaptureButtonPressed]}
          onPress={onRecapture}
          disabled={isLoading}
        >
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
          <Text style={styles.recaptureButtonText}>Recapturar</Text>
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
              <Text style={styles.confirmButtonText}>Confirmar</Text>
              <Ionicons name="checkmark" size={20} color={COLORS.white} />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
});

export default function CaptureScreen() {
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const media = useMedia();

  const handleCapture = useCallback((uri: string) => {
    setCapturedImageUri(uri);
  }, []);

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

          {/* Steps */}
          <View style={styles.webCameraSteps}>
            <View style={styles.webCameraStep}>
              <View style={styles.webCameraStepIcon}>
                <Ionicons name="sunny" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.webCameraStepText}>1. Buena iluminacion</Text>
            </View>
            <View style={styles.webCameraStep}>
              <View style={styles.webCameraStepIcon}>
                <Ionicons name="phone-portrait" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.webCameraStepText}>2. Mantenga la posicion</Text>
            </View>
            <View style={styles.webCameraStep}>
              <View style={styles.webCameraStepIcon}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.webCameraStepText}>3. Imagen correcta</Text>
            </View>
          </View>

          <Pressable style={styles.webCaptureButton}>
            <Ionicons name="camera" size={20} color={COLORS.white} />
            <Text style={styles.webCaptureButtonText}>CAPTURAR IMAGEN</Text>
          </Pressable>
        </View>

        {/* Right side - Instructions */}
        <ScrollView 
          style={styles.webInstructionsSection}
          contentContainerStyle={styles.webInstructionsContent}
        >
          {/* Back button */}
          <Pressable style={styles.webBackButton} onPress={handleCancel}>
            <Ionicons name="arrow-back" size={20} color="#64748B" />
            <Text style={styles.webBackText}>Volver</Text>
          </Pressable>

          <Text style={styles.webInstructionsTitle}>
            Como capturar la imagen correctamente
          </Text>

          {/* Steps */}
          <View style={styles.webStepsContainer}>
            <WebStepCard
              number={1}
              icon="sunny"
              title="Iluminacion adecuada."
              description="Busca un lugar con luz natural indirecta. Evita sombras en el ojo."
            />
            <WebStepCard
              number={2}
              icon="phone-portrait"
              title="Posicion correcta."
              description="Sosten el telefono firme y baja suavemente el parpado inferior."
            />
            <WebStepCard
              number={3}
              icon="camera"
              title="Captura."
              description="Asegurate de que la conjuntiva se vea clara y presiona el boton."
            />
          </View>

          {/* Motivational message */}
          <View style={styles.webMotivationalMessage}>
            <Ionicons name="heart" size={20} color={COLORS.primary} />
            <Text style={styles.webMotivationalText}>
              Tu participacion es clave para la prevencion. Gracias por cuidar la salud de tus hijos!
            </Text>
          </View>

          {/* Family image */}
          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.webFamilyImage}
            resizeMode="contain"
          />
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Camera with overlay
  return (
    <View style={styles.cameraContainer}>
      <StatusBar barStyle="light-content" />
      <CameraView onCapture={handleCapture} onCancel={handleCancel} facing="back" />
      <CaptureGuide showLightingIndicator={true} />
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },

  // Preview styles
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewHeader: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  previewLogo: {
    width: 100,
    height: 36,
  },
  previewHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  previewImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  previewMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  previewMessageText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.white,
  },
  previewButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
  recaptureButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  recaptureButtonPressed: {
    backgroundColor: '#F3F4F6',
  },
  recaptureButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  confirmButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  buttonDisabled: {
    opacity: 0.7,
  },

  // Web styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webCameraSection: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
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
    backgroundColor: '#1a1a1a',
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
    borderColor: '#4FD1C5',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  webCameraPlaceholderText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  webCameraSteps: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  webCameraStep: {
    alignItems: 'center',
    gap: 8,
  },
  webCameraStepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webCameraStepText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  webCaptureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 30,
    gap: 10,
  },
  webCaptureButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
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
    marginBottom: 32,
  },
  webStepsContainer: {
    gap: 24,
    marginBottom: 32,
  },
  webStepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  webStepIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webStepContent: {
    flex: 1,
  },
  webStepTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 2,
  },
  webStepName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webStepDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  webMotivationalMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 32,
  },
  webMotivationalText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
    lineHeight: 20,
  },
  webFamilyImage: {
    width: '100%',
    height: 200,
    borderRadius: 16,
  },
});
