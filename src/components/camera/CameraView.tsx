import React, { useRef, useState } from 'react';
import { StyleSheet, Pressable, View as RNView } from 'react-native';
import { CameraView as ExpoCameraView, useCameraPermissions } from 'expo-camera';
import { YStack, XStack, Text, Spinner } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Button } from '@components/ui';

export interface CameraViewProps {
  /** Callback when a photo is captured */
  onCapture: (uri: string) => void;
  /** Optional callback when user cancels/closes camera */
  onCancel?: () => void;
  /** Camera facing direction */
  facing?: 'front' | 'back';
}

/**
 * Base camera component for capturing photos.
 * Handles permission requests, camera preview, and photo capture.
 */
export function CameraView({
  onCapture,
  onCancel,
  facing = 'back',
}: CameraViewProps) {
  const cameraRef = useRef<ExpoCameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [currentFacing, setCurrentFacing] = useState<'front' | 'back'>(facing);

  // Permission not yet determined
  if (!permission) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center" backgroundColor="$background">
        <Spinner size="large" color="$primary" />
        <Text marginTop="$3" color="$textSecondary">
          Cargando...
        </Text>
      </YStack>
    );
  }

  // Permission denied - show request UI
  if (!permission.granted) {
    return (
      <YStack
        flex={1}
        justifyContent="center"
        alignItems="center"
        backgroundColor="$background"
        padding="$4"
        gap="$4"
      >
        <Feather name="camera-off" size={64} color="#888" />
        <Text fontSize="$5" fontWeight="600" textAlign="center">
          Permiso de cámara requerido
        </Text>
        <Text fontSize="$3" color="$textSecondary" textAlign="center">
          Para evaluar la anemia, necesitamos acceso a tu cámara para capturar imágenes.
        </Text>
        <Button variant="primary" onPress={requestPermission}>
          Permitir acceso a cámara
        </Button>
        {onCancel && (
          <Button variant="outline" onPress={onCancel}>
            Cancelar
          </Button>
        )}
      </YStack>
    );
  }

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) {
      return;
    }

    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (photo?.uri) {
        onCapture(photo.uri);
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  const toggleFacing = () => {
    setCurrentFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  };

  return (
    <RNView style={styles.container}>
      <ExpoCameraView
        ref={cameraRef}
        style={styles.camera}
        facing={currentFacing}
      >
        {/* Top controls */}
        <XStack
          position="absolute"
          top={0}
          left={0}
          right={0}
          padding="$4"
          paddingTop="$6"
          justifyContent="space-between"
          alignItems="center"
        >
          {onCancel && (
            <Pressable onPress={onCancel} style={styles.topButton}>
              <Feather name="x" size={28} color="#fff" />
            </Pressable>
          )}
          <RNView style={{ flex: 1 }} />
          <Pressable onPress={toggleFacing} style={styles.topButton}>
            <Feather name="refresh-cw" size={24} color="#fff" />
          </Pressable>
        </XStack>

        {/* Bottom controls */}
        <XStack
          position="absolute"
          bottom={0}
          left={0}
          right={0}
          padding="$4"
          paddingBottom="$6"
          justifyContent="center"
          alignItems="center"
        >
          <Pressable
            onPress={handleCapture}
            disabled={isCapturing}
            style={[
              styles.captureButton,
              isCapturing && styles.captureButtonDisabled,
            ]}
          >
            {isCapturing ? (
              <Spinner size="small" color="#fff" />
            ) : (
              <RNView style={styles.captureButtonInner} />
            )}
          </Pressable>
        </XStack>
      </ExpoCameraView>
    </RNView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  topButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  captureButtonDisabled: {
    opacity: 0.6,
  },
  captureButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
});
