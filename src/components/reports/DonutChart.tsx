import { memo, useMemo } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@components/children/shared';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSegment[];
  size?: number;
  thickness?: number;
  showLegend?: boolean;
  centerLabel?: string;
  centerValue?: string | number;
}

const isWeb = Platform.OS === 'web';

export const DonutChart = memo(function DonutChart({
  data,
  size = 160,
  thickness = 24,
  showLegend = true,
  centerLabel,
  centerValue,
}: DonutChartProps) {
  const total = useMemo(
    () => data.reduce((sum, item) => sum + item.value, 0),
    [data]
  );

  const gradientString = useMemo(() => {
    if (total === 0) {
      return `conic-gradient(${COLORS.gray200} 0deg 360deg)`;
    }

    let currentAngle = 0;
    const segments: string[] = [];

    data.forEach((item) => {
      const angle = (item.value / total) * 360;
      segments.push(`${item.color} ${currentAngle}deg ${currentAngle + angle}deg`);
      currentAngle += angle;
    });

    return `conic-gradient(${segments.join(', ')})`;
  }, [data, total]);

  if (!isWeb) {
    return (
      <View style={styles.fallbackContainer}>
        <Text style={styles.fallbackText}>Gráfico no disponible</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.chartRow}>
        <View
          style={[
            styles.donut,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
            { background: gradientString } as never,
          ]}
        >
          <View
            style={[
              styles.donutInner,
              {
                width: size - thickness * 2,
                height: size - thickness * 2,
                borderRadius: (size - thickness * 2) / 2,
              },
            ]}
          >
            {centerValue !== undefined && (
              <Text style={styles.centerValue}>{centerValue}</Text>
            )}
            {centerLabel && (
              <Text style={styles.centerLabel}>{centerLabel}</Text>
            )}
          </View>
        </View>

        {showLegend && (
          <View style={styles.legend}>
            {data.map((item, index) => {
              const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0';
              return (
                <View key={index} style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, { backgroundColor: item.color }]}
                  />
                  <View style={styles.legendText}>
                    <Text style={styles.legendLabel}>{item.label}</Text>
                    <Text style={styles.legendValue}>
                      {item.value} ({percentage}%)
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {},
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xl,
  },
  donut: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutInner: {
    backgroundColor: COLORS.neumorphBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  centerLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  legend: {
    gap: SPACING.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  legendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  legendText: {
    gap: 2,
  },
  legendLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  legendValue: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  fallbackContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg,
  },
  fallbackText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
});
