import React, { useRef, useState, memo } from 'react';
import { StyleSheet, Pressable, View, Text, Image, Platform } from 'react-native';
import { CameraView as ExpoCameraView, useCameraPermissions } from 'expo-camera';
import { Spinner } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
};

export interface CameraViewProps {
  onCapture: (uri: string) => void;
  onCancel?: () => void;
  facing?: 'front' | 'back';
}

const PermissionRequest = memo(function PermissionRequest({ 
  onRequest, 
  onCancel 
}: { 
  onRequest: () => void; 
  onCancel?: () => void;
}) {
  return (
    <View style={styles.permissionContainer}>
      <View style={styles.permissionIconContainer}>
        <Ionicons name="camera-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.permissionTitle}>Permiso de camara requerido</Text>
      <Text style={styles.permissionText}>
        Para evaluar la anemia, necesitamos acceso a tu camara para capturar imagenes.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.permissionButton, pressed && styles.permissionButtonPressed]}
        onPress={onRequest}
      >
        <Ionicons name="camera" size={20} color={COLORS.white} />
        <Text style={styles.permissionButtonText}>Permitir acceso a camara</Text>
      </Pressable>
      {onCancel && (
        <Pressable style={styles.cancelLink} onPress={onCancel}>
          <Text style={styles.cancelLinkText}>Cancelar</Text>
        </Pressable>
      )}
    </View>
  );
});

export function CameraView({
  onCapture,
  onCancel,
  facing = 'back',
}: CameraViewProps) {
  const cameraRef = useRef<ExpoCameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [currentFacing, setCurrentFacing] = useState<'front' | 'back'>(facing);

  if (!permission) {
    return (
      <View style={styles.loadingContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return <PermissionRequest onRequest={requestPermission} onCancel={onCancel} />;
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
    <View style={styles.container}>
      <ExpoCameraView
        ref={cameraRef}
        style={styles.camera}
        facing={currentFacing}
      />
      
      {/* Header overlay */}
      <View style={styles.header}>
        <Image
          source={require('../../../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <View style={styles.headerRight}>
          <Pressable onPress={toggleFacing} style={styles.headerButton}>
            <Ionicons name="camera-reverse" size={22} color={COLORS.white} />
          </Pressable>
          {onCancel && (
            <Pressable onPress={onCancel} style={styles.headerButton}>
              <Ionicons name="close" size={24} color={COLORS.white} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Title bar */}
      <View style={styles.titleBar}>
        <Text style={styles.titleText}>Captura de la conjuntiva</Text>
      </View>

      {/* Capture button - exposed for external use */}
      <View style={styles.captureButtonContainer}>
        <Pressable
          onPress={handleCapture}
          disabled={isCapturing}
          style={({ pressed }) => [
            styles.captureButton,
            pressed && styles.captureButtonPressed,
            isCapturing && styles.captureButtonDisabled,
          ]}
        >
          {isCapturing ? (
            <Spinner size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="camera" size={20} color={COLORS.white} />
              <Text style={styles.captureButtonText}>CAPTURAR IMAGEN</Text>
            </>
          )}
        </Pressable>
      </View>

      {/* Help link */}
      <View style={styles.helpContainer}>
        <Pressable style={styles.helpLink}>
          <View style={styles.helpIconContainer}>
            <Ionicons name="help" size={16} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.helpTitle}>Necesitas ayuda?</Text>
            <Text style={styles.helpSubtitle}>Toca aqui para ver un video</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#E8F5F0',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#E8F5F0',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  permissionIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(43,139,123,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 300,
  },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
  },
  permissionButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  cancelLink: {
    marginTop: 20,
    paddingVertical: 10,
  },
  cancelLinkText: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '500',
  },
  
  // Header
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
    zIndex: 20,
  },
  logo: {
    width: 100,
    height: 36,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 98 : 78,
    left: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    zIndex: 20,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Capture button
  captureButtonContainer: {
    position: 'absolute',
    bottom: 130,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  captureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 28,
    gap: 10,
  },
  captureButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  captureButtonDisabled: {
    opacity: 0.7,
  },
  captureButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.5,
  },

  // Help
  helpContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 20,
  },
  helpLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  helpIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(43,139,123,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  helpSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
