import { useState, useCallback } from 'react';
import { Image, StyleSheet, View as RNView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { YStack, XStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Button } from '@components/ui/Button';
import { CameraView, CaptureGuide } from '@components/camera';

type CaptureStep = 'instructions' | 'camera' | 'preview';

interface CaptureStepInfo {
  number: number;
  title: string;
  description: string;
}

const CAPTURE_STEPS: CaptureStepInfo[] = [
  {
    number: 1,
    title: 'Preparación',
    description: 'Ubica al niño en un lugar bien iluminado, preferiblemente con luz natural.',
  },
  {
    number: 2,
    title: 'Posición del ojo',
    description: 'Pide al niño que mire hacia arriba para exponer la parte inferior del ojo (conjuntiva).',
  },
  {
    number: 3,
    title: 'Captura',
    description: 'Posiciona el ojo dentro del marco oval y toma la foto cuando esté bien centrado.',
  },
];

function InstructionsStep({ onContinue }: { onContinue: () => void }) {
  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      {/* Header */}
      <YStack gap="$2" marginBottom="$6">
        <Text fontSize="$6" fontWeight="700" color="$textPrimary">
          Instrucciones de Captura
        </Text>
        <Text fontSize="$3" color="$textSecondary">
          Sigue estos pasos para obtener una imagen de calidad para la evaluación.
        </Text>
      </YStack>

      {/* Steps */}
      <YStack gap="$4" flex={1}>
        {CAPTURE_STEPS.map((step) => (
          <XStack key={step.number} gap="$3" alignItems="flex-start">
            {/* Step number */}
            <YStack
              width={36}
              height={36}
              backgroundColor="$primary"
              borderRadius={18}
              alignItems="center"
              justifyContent="center"
            >
              <Text fontSize="$4" fontWeight="700" color="white">
                {step.number}
              </Text>
            </YStack>

            {/* Step content */}
            <YStack flex={1} gap="$1">
              <Text fontSize="$4" fontWeight="600" color="$textPrimary">
                {step.title}
              </Text>
              <Text fontSize="$3" color="$textSecondary" lineHeight={20}>
                {step.description}
              </Text>
            </YStack>
          </XStack>
        ))}
      </YStack>

      {/* Tips section */}
      <YStack
        backgroundColor="rgba(33, 150, 243, 0.1)"
        padding="$3"
        borderRadius="$3"
        marginBottom="$4"
      >
        <XStack gap="$2" alignItems="center" marginBottom="$2">
          <Feather name="info" size={18} color="#2196F3" />
          <Text fontSize="$3" fontWeight="600" color="#2196F3">
            Consejos
          </Text>
        </XStack>
        <YStack gap="$1">
          <Text fontSize="$2" color="$textSecondary">
            • Evita sombras sobre el rostro del niño
          </Text>
          <Text fontSize="$2" color="$textSecondary">
            • Asegúrate de que el ojo esté enfocado
          </Text>
          <Text fontSize="$2" color="$textSecondary">
            • La imagen debe ser nítida, no borrosa
          </Text>
        </YStack>
      </YStack>

      {/* Continue button */}
      <Button variant="primary" size="large" onPress={onContinue}>
        <XStack gap="$2" alignItems="center">
          <Text color="white" fontWeight="600">
            Comenzar Captura
          </Text>
          <Feather name="camera" size={18} color="white" />
        </XStack>
      </Button>
    </YStack>
  );
}

interface PreviewStepProps {
  imageUri: string;
  onRecapture: () => void;
  onConfirm: () => void;
}

function PreviewStep({ imageUri, onRecapture, onConfirm }: PreviewStepProps) {
  return (
    <YStack flex={1} backgroundColor="#000">
      {/* Image preview */}
      <RNView style={styles.previewContainer}>
        <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" />
      </RNView>

      {/* Bottom controls */}
      <YStack
        padding="$4"
        paddingBottom="$6"
        backgroundColor="rgba(0,0,0,0.8)"
        gap="$3"
      >
        {/* Instructions */}
        <XStack
          backgroundColor="rgba(255,255,255,0.1)"
          padding="$3"
          borderRadius="$3"
          alignItems="center"
          gap="$2"
        >
          <Feather name="check-circle" size={20} color="#22c55e" />
          <Text color="white" fontSize="$3" flex={1}>
            Revisa que la imagen sea clara y el ojo esté bien visible.
          </Text>
        </XStack>

        {/* Buttons */}
        <XStack gap="$3">
          <Button
            variant="outline"
            size="large"
            onPress={onRecapture}
            flex={1}
          >
            <XStack gap="$2" alignItems="center">
              <Feather name="refresh-cw" size={18} color="#2196F3" />
              <Text color="#2196F3" fontWeight="600">
                Recapturar
              </Text>
            </XStack>
          </Button>

          <Button
            variant="primary"
            size="large"
            onPress={onConfirm}
            flex={1}
          >
            <XStack gap="$2" alignItems="center">
              <Text color="white" fontWeight="600">
                Confirmar
              </Text>
              <Feather name="check" size={18} color="white" />
            </XStack>
          </Button>
        </XStack>
      </YStack>
    </YStack>
  );
}

export default function CaptureScreen() {
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const [step, setStep] = useState<CaptureStep>('instructions');
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);

  const handleStartCapture = useCallback(() => {
    setStep('camera');
  }, []);

  const handleCapture = useCallback((uri: string) => {
    setCapturedImageUri(uri);
    setStep('preview');
  }, []);

  const handleRecapture = useCallback(() => {
    setCapturedImageUri(null);
    setStep('camera');
  }, []);

  const handleConfirm = useCallback(() => {
    // Navigate to processing screen with image
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (router.push as any)({
      pathname: '/(app)/(tabs)/evaluations/processing',
      params: {
        childId,
        imageUri: capturedImageUri,
      },
    });
  }, [childId, capturedImageUri]);

  const handleCancel = useCallback(() => {
    router.back();
  }, []);

  // Instructions step
  if (step === 'instructions') {
    return <InstructionsStep onContinue={handleStartCapture} />;
  }

  // Preview step
  if (step === 'preview' && capturedImageUri) {
    return (
      <PreviewStep
        imageUri={capturedImageUri}
        onRecapture={handleRecapture}
        onConfirm={handleConfirm}
      />
    );
  }

  // Camera step (default)
  return (
    <RNView style={styles.cameraContainer}>
      <CameraView onCapture={handleCapture} onCancel={handleCancel} facing="back" />
      <CaptureGuide showLightingIndicator={true} />
    </RNView>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
});
