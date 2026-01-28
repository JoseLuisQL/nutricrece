import { memo, useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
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

function TrendChartComponent({ data, height = 180, showLabels = true }: TrendChartProps) {
  const { width: screenWidth } = useWindowDimensions();

  const chartData = useMemo(() => {
    if (data.length === 0) return null;

    // Sort by date ascending
    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Responsive chart width
    const chartWidth = Math.min(screenWidth - 80, 360);
    const chartHeight = height;
    
    // Chart dimensions with proper padding
    const paddingLeft = 36;
    const paddingRight = 16;
    const paddingTop = 16;
    const paddingBottom = showLabels ? 32 : 16;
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

    // Create smooth path using simple lines (more reliable than bezier)
    let pathD = '';
    points.forEach((point, index) => {
      if (index === 0) {
        pathD += `M ${point.x} ${point.y}`;
      } else {
        pathD += ` L ${point.x} ${point.y}`;
      }
    });

    // Create area path for fill
    let areaD = pathD;
    if (points.length > 0) {
      areaD += ` L ${points[points.length - 1].x} ${paddingTop + plotHeight}`;
      areaD += ` L ${points[0].x} ${paddingTop + plotHeight} Z`;
    }

    // Grid lines (horizontal) - only 0%, 50%, 100%
    const gridLines = [0, 50, 100].map(value => ({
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
      paddingRight,
      paddingTop,
      plotWidth,
      plotHeight,
    };
  }, [data, height, showLabels, screenWidth]);

  if (!chartData || data.length === 0) {
    return (
      <View style={[styles.container, { minHeight: height }]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No hay datos suficientes para mostrar tendencia</Text>
        </View>
      </View>
    );
  }

  const { points, pathD, areaD, gridLines, chartWidth, chartHeight, paddingLeft, plotWidth } = chartData;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tendencia de Probabilidad</Text>
      <View style={styles.chartWrapper}>
        <Svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {/* Grid lines */}
          {gridLines.map((line, index) => (
            <Line
              key={index}
              x1={paddingLeft}
              y1={line.y}
              x2={paddingLeft + plotWidth}
              y2={line.y}
              stroke={COLORS.border}
              strokeWidth={1}
            />
          ))}

          {/* Y-axis labels */}
          {gridLines.map((line, index) => (
            <SvgText
              key={`label-${index}`}
              x={paddingLeft - 8}
              y={line.y + 4}
              fontSize={10}
              fill={COLORS.textMuted}
              textAnchor="end"
              fontFamily="System"
            >
              {line.label}
            </SvgText>
          ))}

          {/* Area under curve */}
          <Path
            d={areaD}
            fill={COLORS.primaryLight}
            opacity={0.6}
          />

          {/* Line */}
          <Path
            d={pathD}
            stroke={COLORS.primary}
            strokeWidth={2.5}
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
              r={5}
              fill={getRiskColor(point.riskLevel)}
              stroke={COLORS.white}
              strokeWidth={2}
            />
          ))}

          {/* X-axis labels */}
          {showLabels && points.length > 0 && (
            <>
              <SvgText
                x={points[0].x}
                y={chartHeight - 8}
                fontSize={9}
                fill={COLORS.textMuted}
                textAnchor="start"
                fontFamily="System"
              >
                {formatDateLabel(points[0].date)}
              </SvgText>
              {points.length > 1 && (
                <SvgText
                  x={points[points.length - 1].x}
                  y={chartHeight - 8}
                  fontSize={9}
                  fill={COLORS.textMuted}
                  textAnchor="end"
                  fontFamily="System"
                >
                  {formatDateLabel(points[points.length - 1].date)}
                </SvgText>
              )}
            </>
          )}
        </Svg>
      </View>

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
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  chartWrapper: {
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 12,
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
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});

export const TrendChart = memo(TrendChartComponent);
