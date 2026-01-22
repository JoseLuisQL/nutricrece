import React, { memo } from 'react';
import { StyleSheet, View, Text, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#2B8B7B',
  captureFrame: '#4FD1C5',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
};

export interface CaptureGuideProps {
  isLightingAdequate?: boolean;
  showLightingIndicator?: boolean;
}

interface StepCardProps {
  number: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  isActive?: boolean;
}

const StepCard = memo(function StepCard({ number, icon, title, subtitle, isActive }: StepCardProps) {
  return (
    <View style={[styles.stepCard, isActive && styles.stepCardActive]}>
      <View style={styles.stepIconContainer}>
        <Ionicons name={icon} size={18} color={COLORS.primary} />
      </View>
      <Text style={styles.stepNumber}>{number}. {title}</Text>
      <Text style={styles.stepSubtitle}>{subtitle}</Text>
    </View>
  );
});

export function CaptureGuide({
  isLightingAdequate = true,
  showLightingIndicator = true,
}: CaptureGuideProps) {
  const headerHeight = Platform.OS === 'ios' ? 140 : 120;
  
  return (
    <View style={styles.container} pointerEvents="box-none">
      {/* Oval frame in center */}
      <View style={[styles.frameArea, { marginTop: headerHeight }]} pointerEvents="none">
        <View style={styles.captureFrame}>
          {/* Corner markers */}
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>
      </View>

      {/* 3 Steps cards */}
      <View style={styles.stepsContainer} pointerEvents="none">
        <StepCard
          number={1}
          icon="sunny"
          title="Buena"
          subtitle="iluminacion"
          isActive={isLightingAdequate}
        />
        <StepCard
          number={2}
          icon="phone-portrait"
          title="Mantenga"
          subtitle="la posicion"
        />
        <StepCard
          number={3}
          icon="checkmark-circle"
          title="Imagen"
          subtitle="correcta"
        />
      </View>

      {/* Lighting indicator */}
      {showLightingIndicator && (
        <View style={styles.lightingIndicator} pointerEvents="none">
          <View style={[
            styles.lightingBadge,
            { backgroundColor: isLightingAdequate ? 'rgba(34,197,94,0.95)' : 'rgba(239,68,68,0.95)' }
          ]}>
            <Ionicons
              name={isLightingAdequate ? 'sunny' : 'warning'}
              size={16}
              color={COLORS.white}
            />
            <Text style={styles.lightingText}>
              {isLightingAdequate ? 'Iluminacion adecuada' : 'Necesita mas luz'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const FRAME_WIDTH = 260;
const FRAME_HEIGHT = 160;
const CORNER_SIZE = 20;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 15,
  },
  frameArea: {
    alignItems: 'center',
    justifyContent: 'center',
    height: FRAME_HEIGHT + 40,
  },
  captureFrame: {
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    borderRadius: FRAME_HEIGHT / 2,
    borderWidth: 3,
    borderColor: COLORS.captureFrame,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
  },
  cornerTopLeft: {
    top: -2,
    left: 25,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: COLORS.captureFrame,
    borderTopLeftRadius: 6,
  },
  cornerTopRight: {
    top: -2,
    right: 25,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: COLORS.captureFrame,
    borderTopRightRadius: 6,
  },
  cornerBottomLeft: {
    bottom: -2,
    left: 25,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderColor: COLORS.captureFrame,
    borderBottomLeftRadius: 6,
  },
  cornerBottomRight: {
    bottom: -2,
    right: 25,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderColor: COLORS.captureFrame,
    borderBottomRightRadius: 6,
  },
  stepsContainer: {
    position: 'absolute',
    bottom: 200,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stepCardActive: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  stepIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(43,139,123,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 1,
  },
  lightingIndicator: {
    position: 'absolute',
    bottom: 155,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  lightingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 8,
  },
  lightingText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
