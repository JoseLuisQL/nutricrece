import { memo, useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';

const COLORS = {
  primary: '#2B8B7B',
  primaryLight: '#E8F5F0',
  neumorphBg: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: 'rgba(0,0,0,0.06)',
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
  containerWidth?: number;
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

function TrendChartComponent({ data, height = 220, showLabels = true, containerWidth }: TrendChartProps) {
  const { width: screenWidth } = useWindowDimensions();
  const isWebPlatform = Platform.OS === 'web';

  const chartData = useMemo(() => {
    if (data.length === 0) return null;

    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Responsive chart width - use full container width
    const availableWidth = containerWidth || screenWidth;
    const chartWidth = isWebPlatform 
      ? Math.max(availableWidth - 64, 400) // Web: full width minus padding
      : Math.min(availableWidth - 32, 600); // Mobile: with some padding
    const chartHeight = height;
    
    // Chart dimensions with proper padding
    const paddingLeft = 48;
    const paddingRight = 24;
    const paddingTop = 24;
    const paddingBottom = showLabels ? 48 : 24;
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

    // Create smooth curved path using quadratic bezier
    let pathD = '';
    points.forEach((point, index) => {
      if (index === 0) {
        pathD += `M ${point.x} ${point.y}`;
      } else {
        const prev = points[index - 1];
        const midX = (prev.x + point.x) / 2;
        pathD += ` Q ${prev.x + (midX - prev.x) * 0.5} ${prev.y}, ${midX} ${(prev.y + point.y) / 2}`;
        pathD += ` Q ${midX + (point.x - midX) * 0.5} ${point.y}, ${point.x} ${point.y}`;
      }
    });

    // Simple line path for fallback
    let linePathD = '';
    points.forEach((point, index) => {
      if (index === 0) {
        linePathD += `M ${point.x} ${point.y}`;
      } else {
        linePathD += ` L ${point.x} ${point.y}`;
      }
    });

    // Create area path for fill
    let areaD = linePathD;
    if (points.length > 0) {
      areaD += ` L ${points[points.length - 1].x} ${paddingTop + plotHeight}`;
      areaD += ` L ${points[0].x} ${paddingTop + plotHeight} Z`;
    }

    // Grid lines (horizontal) - 0%, 25%, 50%, 75%, 100%
    const gridLines = [0, 25, 50, 75, 100].map(value => ({
      y: paddingTop + plotHeight - (value / 100) * plotHeight,
      label: `${value}%`,
    }));

    // Calculate date labels to show (max 5-6 labels)
    const maxLabels = Math.min(6, points.length);
    const labelStep = Math.max(1, Math.floor(points.length / maxLabels));
    const dateLabels = points.filter((_, i) => 
      i === 0 || i === points.length - 1 || i % labelStep === 0
    );

    return {
      points,
      pathD: linePathD, // Use simple line path for reliability
      areaD,
      gridLines,
      dateLabels,
      chartWidth,
      chartHeight,
      paddingLeft,
      paddingRight,
      paddingTop,
      paddingBottom,
      plotWidth,
      plotHeight,
    };
  }, [data, height, showLabels, screenWidth, containerWidth, isWebPlatform]);

  if (!chartData || data.length === 0) {
    return (
      <View style={[styles.container, { minHeight: height }]}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No hay datos suficientes para mostrar tendencia</Text>
        </View>
      </View>
    );
  }

  const { points, pathD, areaD, gridLines, dateLabels, chartWidth, chartHeight, paddingLeft, plotWidth, paddingTop, plotHeight } = chartData;

  return (
    <View style={styles.container}>
      <View style={styles.chartWrapper}>
        <Svg 
          width="100%" 
          height={chartHeight} 
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <Defs>
            <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.3} />
              <Stop offset="100%" stopColor={COLORS.primary} stopOpacity={0.05} />
            </LinearGradient>
          </Defs>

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
              strokeDasharray={index === 2 ? "0" : "4,4"}
            />
          ))}

          {/* Y-axis labels */}
          {gridLines.map((line, index) => (
            <SvgText
              key={`label-${index}`}
              x={paddingLeft - 12}
              y={line.y + 4}
              fontSize={11}
              fill={COLORS.textMuted}
              textAnchor="end"
              fontFamily="System"
              fontWeight="500"
            >
              {line.label}
            </SvgText>
          ))}

          {/* Area under curve with gradient */}
          <Path
            d={areaD}
            fill="url(#areaGradient)"
          />

          {/* Main line */}
          <Path
            d={pathD}
            stroke={COLORS.primary}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data points with larger radius */}
          {points.map((point, index) => (
            <Circle
              key={index}
              cx={point.x}
              cy={point.y}
              r={7}
              fill={getRiskColor(point.riskLevel)}
              stroke={COLORS.white}
              strokeWidth={3}
            />
          ))}

          {/* X-axis date labels */}
          {showLabels && dateLabels.map((point, index) => (
            <SvgText
              key={`date-${index}`}
              x={point.x}
              y={chartHeight - 12}
              fontSize={11}
              fill={COLORS.textSecondary}
              textAnchor="middle"
              fontFamily="System"
              fontWeight="500"
            >
              {formatDateLabel(point.date)}
            </SvgText>
          ))}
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
    width: '100%',
  },
  chartWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

export const TrendChart = memo(TrendChartComponent);
