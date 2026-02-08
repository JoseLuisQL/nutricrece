import { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@components/children/shared';

export interface BarItem {
  label: string;
  value: number;
  color: string;
}

interface BarChartProps {
  data: BarItem[];
  maxValue?: number;
  showValues?: boolean;
  horizontal?: boolean;
}

export const BarChart = memo(function BarChart({
  data,
  maxValue,
  showValues = true,
  horizontal = true,
}: BarChartProps) {
  const max = maxValue || Math.max(...data.map((d) => d.value), 1);

  if (horizontal) {
    return (
      <View style={styles.container}>
        {data.map((item, index) => {
          const percentage = (item.value / max) * 100;
          return (
            <View key={index} style={styles.horizontalRow}>
              <Text style={styles.label} numberOfLines={1}>
                {item.label}
              </Text>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${Math.max(percentage, 2)}%`,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>
              {showValues && <Text style={styles.value}>{item.value}</Text>}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.verticalContainer}>
      <View style={styles.verticalBarsRow}>
        {data.map((item, index) => {
          const percentage = (item.value / max) * 100;
          return (
            <View key={index} style={styles.verticalBarWrapper}>
              <View style={styles.verticalBarContainer}>
                <View
                  style={[
                    styles.verticalBar,
                    {
                      height: `${Math.max(percentage, 2)}%`,
                      backgroundColor: item.color,
                    },
                  ]}
                />
              </View>
              {showValues && (
                <Text style={styles.verticalValue}>{item.value}</Text>
              )}
            </View>
          );
        })}
      </View>
      <View style={styles.verticalLabelsRow}>
        {data.map((item, index) => (
          <Text key={index} style={styles.verticalLabel} numberOfLines={2}>
            {item.label}
          </Text>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  label: {
    width: 100,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  barContainer: {
    flex: 1,
    height: 24,
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: RADIUS.md,
  },
  value: {
    width: 40,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'right',
  },
  verticalContainer: {
    gap: SPACING.sm,
  },
  verticalBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 160,
    gap: SPACING.sm,
  },
  verticalBarWrapper: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  verticalBarContainer: {
    width: '80%',
    height: '100%',
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  verticalBar: {
    width: '100%',
    borderRadius: RADIUS.md,
  },
  verticalValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  verticalLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  verticalLabel: {
    flex: 1,
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
