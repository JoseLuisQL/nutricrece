import { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';

const COLORS = {
  primary: '#2B8B7B',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  grayLight: '#F3F4F6',
};

interface DataPoint {
  date: string;
  value: number;
  riskLevel: 'very_low' | 'low' | 'medium' | 'high';
}

interface TrendChartProps {
  data: DataPoint[];
  height?: number;
  showLabels?: boolean;
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

function getRiskColor(riskLevel: string): string {
  switch (riskLevel) {
    case 'high':
      return COLORS.danger;
    case 'medium':
      return COLORS.warning;
    default:
      return COLORS.success;
  }
}

function TrendChartComponent({ data, height = 160, showLabels = true }: TrendChartProps) {
  const chartData = useMemo(() => {
    if (data.length === 0) return null;

    // Sort by date ascending
    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Chart dimensions
    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = showLabels ? 40 : 20;
    const chartWidth = 320;
    const chartHeight = height;
    const plotWidth = chartWidth - paddingLeft - paddingRight;
    const plotHeight = chartHeight - paddingTop - paddingBottom;

    // Value range (0-100 for probability)
    const minValue = 0;
    const maxValue = 100;
    const valueRange = maxValue - minValue;

    // Calculate points
    const points = sorted.map((point, index) => {
      const x = paddingLeft + (sorted.length === 1 ? plotWidth / 2 : (index / (sorted.length - 1)) * plotWidth);
      const y = paddingTop + plotHeight - ((point.value - minValue) / valueRange) * plotHeight;
      return { x, y, ...point };
    });

    // Create path
    let pathD = '';
    points.forEach((point, index) => {
      if (index === 0) {
        pathD += `M ${point.x} ${point.y}`;
      } else {
        // Smooth curve using quadratic bezier
        const prev = points[index - 1];
        const cpX = (prev.x + point.x) / 2;
        pathD += ` Q ${cpX} ${prev.y} ${cpX} ${(prev.y + point.y) / 2}`;
        pathD += ` Q ${cpX} ${point.y} ${point.x} ${point.y}`;
      }
    });

    // Create area path (for gradient fill effect)
    let areaD = pathD;
    if (points.length > 0) {
      areaD += ` L ${points[points.length - 1].x} ${paddingTop + plotHeight}`;
      areaD += ` L ${points[0].x} ${paddingTop + plotHeight} Z`;
    }

    // Grid lines (horizontal)
    const gridLines = [0, 25, 50, 75, 100].map(value => ({
      y: paddingTop + plotHeight - (value / 100) * plotHeight,
      label: `${value}%`,
    }));

    return {
      points,
      pathD,
      areaD,
      gridLines,
      chartWidth,
      chartHeight,
      paddingLeft,
      paddingTop,
      plotWidth,
      plotHeight,
    };
  }, [data, height, showLabels]);

  if (!chartData || data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No hay datos suficientes para mostrar tendencia</Text>
        </View>
      </View>
    );
  }

  const { points, pathD, areaD, gridLines, chartWidth, chartHeight, paddingLeft, plotWidth } = chartData;

  return (
    <View style={[styles.container, { height }]}>
      <Text style={styles.title}>Tendencia de Probabilidad</Text>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {/* Grid lines */}
        {gridLines.map((line, index) => (
          <Line
            key={index}
            x1={paddingLeft - 5}
            y1={line.y}
            x2={paddingLeft + plotWidth}
            y2={line.y}
            stroke={COLORS.border}
            strokeWidth={1}
            strokeDasharray="4,4"
          />
        ))}

        {/* Y-axis labels */}
        {gridLines.filter((_, i) => i % 2 === 0).map((line, index) => (
          <SvgText
            key={`label-${index}`}
            x={paddingLeft - 10}
            y={line.y + 4}
            fontSize={10}
            fill={COLORS.textMuted}
            textAnchor="end"
          >
            {line.label}
          </SvgText>
        ))}

        {/* Area under curve */}
        <Path
          d={areaD}
          fill={COLORS.primaryLight}
          opacity={0.5}
        />

        {/* Line */}
        <Path
          d={pathD}
          stroke={COLORS.primary}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((point, index) => (
          <Circle
            key={index}
            cx={point.x}
            cy={point.y}
            r={6}
            fill={getRiskColor(point.riskLevel)}
            stroke={COLORS.white}
            strokeWidth={2}
          />
        ))}

        {/* X-axis labels (only first, middle, and last if more than 3) */}
        {showLabels && points.length > 0 && (
          <>
            <SvgText
              x={points[0].x}
              y={chartHeight - 10}
              fontSize={10}
              fill={COLORS.textMuted}
              textAnchor="start"
            >
              {formatDateLabel(points[0].date)}
            </SvgText>
            {points.length > 2 && (
              <SvgText
                x={points[points.length - 1].x}
                y={chartHeight - 10}
                fontSize={10}
                fill={COLORS.textMuted}
                textAnchor="end"
              >
                {formatDateLabel(points[points.length - 1].date)}
              </SvgText>
            )}
          </>
        )}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
          <Text style={styles.legendText}>Bajo</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
          <Text style={styles.legendText}>Medio</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.danger }]} />
          <Text style={styles.legendText}>Alto</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});

export const TrendChart = memo(TrendChartComponent);
