import React from 'react';
import { StyleSheet, View } from 'react-native';
import { YStack, XStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';

export interface CaptureGuideProps {
  /** Whether lighting conditions are adequate (optional indicator) */
  isLightingAdequate?: boolean;
  /** Whether to show the lighting indicator */
  showLightingIndicator?: boolean;
  /** Custom instruction text */
  instructionText?: string;
}

/**
 * Overlay guide component for camera capture.
 * Shows visual guides for capturing the conjunctiva (eye) image correctly.
 */
export function CaptureGuide({
  isLightingAdequate = true,
  showLightingIndicator = true,
  instructionText = 'Posiciona el ojo dentro del marco',
}: CaptureGuideProps) {
  return (
    <View style={styles.container} pointerEvents="none">
      {/* Top instruction area */}
      <YStack
        position="absolute"
        top={80}
        left={0}
        right={0}
        alignItems="center"
        gap="$2"
        paddingHorizontal="$4"
      >
        <XStack
          backgroundColor="rgba(0,0,0,0.6)"
          paddingHorizontal="$4"
          paddingVertical="$2"
          borderRadius="$4"
          alignItems="center"
          gap="$2"
        >
          <Feather name="eye" size={20} color="#fff" />
          <Text color="#fff" fontSize="$4" fontWeight="500">
            Captura de Conjuntiva Ocular
          </Text>
        </XStack>
      </YStack>

      {/* Center capture frame - oval shape for eye */}
      <View style={styles.frameContainer}>
        <View style={styles.captureFrame}>
          {/* Corner markers for visual guidance */}
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>

        {/* Instruction text below frame */}
        <YStack marginTop="$4" alignItems="center" paddingHorizontal="$4">
          <XStack
            backgroundColor="rgba(0,0,0,0.6)"
            paddingHorizontal="$3"
            paddingVertical="$2"
            borderRadius="$3"
            alignItems="center"
            gap="$2"
          >
            <Feather name="crosshair" size={16} color="#fff" />
            <Text color="#fff" fontSize="$3" textAlign="center">
              {instructionText}
            </Text>
          </XStack>

          {/* Additional tips */}
          <YStack marginTop="$3" gap="$1" alignItems="center">
            <XStack
              backgroundColor="rgba(0,0,0,0.5)"
              paddingHorizontal="$2"
              paddingVertical="$1"
              borderRadius="$2"
              alignItems="center"
              gap="$1"
            >
              <Feather name="info" size={12} color="#ccc" />
              <Text color="#ccc" fontSize="$2">
                Mira hacia arriba para exponer la conjuntiva
              </Text>
            </XStack>
          </YStack>
        </YStack>
      </View>

      {/* Lighting indicator (optional) */}
      {showLightingIndicator && (
        <XStack
          position="absolute"
          bottom={140}
          left={0}
          right={0}
          justifyContent="center"
        >
          <XStack
            backgroundColor={
              isLightingAdequate ? 'rgba(34,197,94,0.8)' : 'rgba(239,68,68,0.8)'
            }
            paddingHorizontal="$3"
            paddingVertical="$2"
            borderRadius="$3"
            alignItems="center"
            gap="$2"
          >
            <Feather
              name={isLightingAdequate ? 'sun' : 'alert-triangle'}
              size={16}
              color="#fff"
            />
            <Text color="#fff" fontSize="$2" fontWeight="500">
              {isLightingAdequate
                ? 'Iluminación adecuada'
                : 'Necesita más luz'}
            </Text>
          </XStack>
        </XStack>
      )}
    </View>
  );
}

const FRAME_SIZE = 220;
const CORNER_SIZE = 30;
const CORNER_THICKNESS = 4;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  frameContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureFrame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE * 0.65, // Oval shape for eye
    borderRadius: FRAME_SIZE * 0.35,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.8)',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
  },
  cornerTopLeft: {
    top: -CORNER_THICKNESS / 2,
    left: -CORNER_THICKNESS / 2,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: '#22c55e',
    borderTopLeftRadius: 8,
  },
  cornerTopRight: {
    top: -CORNER_THICKNESS / 2,
    right: -CORNER_THICKNESS / 2,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: '#22c55e',
    borderTopRightRadius: 8,
  },
  cornerBottomLeft: {
    bottom: -CORNER_THICKNESS / 2,
    left: -CORNER_THICKNESS / 2,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: '#22c55e',
    borderBottomLeftRadius: 8,
  },
  cornerBottomRight: {
    bottom: -CORNER_THICKNESS / 2,
    right: -CORNER_THICKNESS / 2,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: '#22c55e',
    borderBottomRightRadius: 8,
  },
});
