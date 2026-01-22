import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Ellipse, G } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const OVERLAY_SIZE = SCREEN_WIDTH * 0.85;

const COLORS = {
  primary: '#14B8A6',
  primaryFill: 'rgba(20, 184, 166, 0.25)',
};

export function EyeOverlay() {
  const centerX = OVERLAY_SIZE / 2;
  const centerY = OVERLAY_SIZE / 2;

  const eyeWidth = OVERLAY_SIZE * 0.75;
  const eyeHeight = OVERLAY_SIZE * 0.35;

  const conjunctivaRx = OVERLAY_SIZE * 0.18;
  const conjunctivaRy = OVERLAY_SIZE * 0.12;
  const conjunctivaY = centerY + eyeHeight * 0.45;

  return (
    <View style={styles.container} pointerEvents="none">
      <Svg width={OVERLAY_SIZE} height={OVERLAY_SIZE} viewBox={`0 0 ${OVERLAY_SIZE} ${OVERLAY_SIZE}`}>
        <G>
          {/* Eye shape with bezier curves */}
          <Path
            d={`
              M ${centerX - eyeWidth / 2} ${centerY}
              Q ${centerX} ${centerY - eyeHeight} ${centerX + eyeWidth / 2} ${centerY}
              Q ${centerX} ${centerY + eyeHeight} ${centerX - eyeWidth / 2} ${centerY}
              Z
            `}
            fill={COLORS.primaryFill}
            stroke={COLORS.primary}
            strokeWidth={3}
          />

          {/* Conjunctiva zone - dashed ellipse */}
          <Ellipse
            cx={centerX}
            cy={conjunctivaY}
            rx={conjunctivaRx}
            ry={conjunctivaRy}
            fill="transparent"
            stroke={COLORS.primary}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
