import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Ellipse, G } from 'react-native-svg';

interface EyeOverlayProps {
  size?: number;
}

const COLORS = {
  primary: '#14B8A6',
  primaryFill: 'rgba(20, 184, 166, 0.25)',
};

export function EyeOverlay({ size }: EyeOverlayProps) {
  const overlaySize = size || 280;
  const centerX = overlaySize / 2;
  const centerY = overlaySize / 2;

  const eyeWidth = overlaySize * 0.75;
  const eyeHeight = overlaySize * 0.35;

  const conjunctivaRx = overlaySize * 0.18;
  const conjunctivaRy = overlaySize * 0.12;
  const conjunctivaY = centerY + eyeHeight * 0.45;

  return (
    <View style={styles.container} pointerEvents="none">
      <Svg width={overlaySize} height={overlaySize} viewBox={`0 0 ${overlaySize} ${overlaySize}`}>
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
