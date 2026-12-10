import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useMedia } from 'tamagui';
import { COLORS, RADIUS, SPACING } from '@components/children/shared';
import {
  BarChart,
  DonutChart,
  DateRangeFilter,
  ExportButtons,
  type BarItem,
  type DonutSegment,
  type DateRange,
} from '@components/reports';
import { useAuthStore } from '@stores/authStore';
import { getChildTerminology } from '@utils/childTerminology';
import {
  getOverviewReport,
  getEvaluationsReport,
  getUsersReport,
  getChildrenReport,
  getTrendsReport,
  exportToExcel,
  exportToPDF,
  type OverviewReport,
  type EvaluationsReport,
  type UsersReport,
  type ChildrenReport,
  type TrendsReport,
  type TrendPeriod,
} from '@services/reportsService';

const ROLE_LABELS: Record<string, string> = {
  parent: 'Padres',
  health_tech: 'Técnicos',
  nutritionist: 'Nutricionistas',
  researcher: 'Investigadores',
  admin: 'Administradores',
};

const ROLE_COLORS: Record<string, string> = {
  parent: COLORS.primary,
  health_tech: COLORS.info,
  nutritionist: COLORS.success,
  researcher: COLORS.warning,
  admin: '#8B5CF6',
};

const RISK_LABELS: Record<string, string> = {
  very_low: 'Muy Bajo',
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
};

const RISK_COLORS: Record<string, string> = {
  very_low: COLORS.success,
  low: COLORS.primary,
  medium: COLORS.warning,
  high: COLORS.danger,
};

// Stat Card Component - Inline for better control
interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  value: number | string;
  label: string;
  subtitle?: string;
}

const StatCard = memo(function StatCard({
  icon,
  iconBg,
  iconColor,
  value,
  label,
  subtitle,
}: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );
});

// Section Card Component
interface SectionCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const SectionCard = memo(function SectionCard({
  title,
  subtitle,
  children,
}: SectionCardProps) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
});

// Period Selector
interface PeriodSelectorProps {
  value: TrendPeriod;
  onChange: (period: TrendPeriod) => void;
}

const PeriodSelector = memo(function PeriodSelector({
  value,
  onChange,
}: PeriodSelectorProps) {
  const periods: { key: TrendPeriod; label: string }[] = [
    { key: 'day', label: 'Diario' },
    { key: 'week', label: 'Semanal' },
    { key: 'month', label: 'Mensual' },
  ];

  return (
    <View style={styles.periodSelector}>
      {periods.map((p) => (
        <Pressable
          key={p.key}
          style={[
            styles.periodBtn,
            value === p.key && styles.periodBtnActive,
          ]}
          onPress={() => onChange(p.key)}
        >
          <Text
            style={[
              styles.periodBtnText,
              value === p.key && styles.periodBtnTextActive,
            ]}
          >
            {p.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

export default function ReportsScreen() {
  const media = useMedia();
  const { user } = useAuthStore();
  const terminology = getChildTerminology(user?.role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewReport | null>(null);
  const [evaluations, setEvaluations] = useState<EvaluationsReport | null>(null);
  const [users, setUsers] = useState<UsersReport | null>(null);
  const [children, setChildren] = useState<ChildrenReport | null>(null);
  const [trends, setTrends] = useState<TrendsReport | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<TrendPeriod>('month');

  const [dateRange, setDateRange] = useState<DateRange>({
    from: null,
    to: null,
  });

  const isWebView = Platform.OS === 'web' && media.gtMd;
  const isAdmin = user?.role === 'admin';

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [overviewData, evaluationsData, usersData, childrenData, trendsData] =
        await Promise.all([
          getOverviewReport(),
          getEvaluationsReport(),
          getUsersReport(),
          getChildrenReport(),
          getTrendsReport(trendPeriod),
        ]);

      setOverview(overviewData);
      setEvaluations(evaluationsData);
      setUsers(usersData);
      setChildren(childrenData);
      setTrends(trendsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar reportes');
    } finally {
      setLoading(false);
    }
  }, [trendPeriod]);

  useEffect(() => {
    if (isWebView && isAdmin) {
      loadReports();
    }
  }, [loadReports, isWebView, isAdmin]);

  const handlePeriodChange = useCallback(async (period: TrendPeriod) => {
    setTrendPeriod(period);
    try {
      const trendsData = await getTrendsReport(period);
      setTrends(trendsData);
    } catch (err) {
      console.error('Error loading trends:', err);
    }
  }, []);

  const handleApplyFilter = useCallback(() => {
    loadReports();
  }, [loadReports]);

  const handleClearFilter = useCallback(() => {
    setDateRange({ from: null, to: null });
    loadReports();
  }, [loadReports]);

  const handleExportExcel = useCallback(async () => {
    await exportToExcel({
      dateFrom: dateRange.from,
      dateTo: dateRange.to,
    });
  }, [dateRange]);

  const handleExportPDF = useCallback(async () => {
    await exportToPDF({
      dateFrom: dateRange.from,
      dateTo: dateRange.to,
    });
  }, [dateRange]);

  const diagnosisData: DonutSegment[] = useMemo(() => {
    if (!evaluations) return [];
    return [
      { label: 'Negativo', value: evaluations.by_diagnosis.negative, color: COLORS.success },
      { label: 'Positivo', value: evaluations.by_diagnosis.positive, color: COLORS.danger },
    ];
  }, [evaluations]);

  const riskData: BarItem[] = useMemo(() => {
    if (!evaluations) return [];
    return Object.entries(evaluations.by_risk_level).map(([key, value]) => ({
      label: RISK_LABELS[key] || key,
      value,
      color: RISK_COLORS[key] || COLORS.gray,
    }));
  }, [evaluations]);

  const roleData: BarItem[] = useMemo(() => {
    if (!users) return [];
    return Object.entries(users.by_role).map(([key, value]) => ({
      label: ROLE_LABELS[key] || key,
      value,
      color: ROLE_COLORS[key] || COLORS.gray,
    }));
  }, [users]);

  const genderData: BarItem[] = useMemo(() => {
    if (!children) return [];
    return [
      { label: 'Masculino', value: children.by_gender.male, color: COLORS.male },
      { label: 'Femenino', value: children.by_gender.female, color: COLORS.female },
      { label: 'Otro', value: children.by_gender.other, color: COLORS.gray },
    ];
  }, [children]);

  const ageData: BarItem[] = useMemo(() => {
    if (!children) return [];
    return children.by_age_group.map((group, idx) => ({
      label: group.range,
      value: group.count,
      color: [COLORS.primary, COLORS.info, COLORS.success, COLORS.warning][idx % 4],
    }));
  }, [children]);

  const trendsEvalData: BarItem[] = useMemo(() => {
    if (!trends) return [];
    return trends.evaluations_by_period.map((p) => ({
      label: p.date,
      value: p.count,
      color: COLORS.primary,
    }));
  }, [trends]);

  if (!isWebView || !isAdmin) {
    return (
      <View style={styles.centerWrap}>
        <Ionicons name="desktop-outline" size={48} color={COLORS.textMuted} />
        <Text style={styles.statusText}>
          Este módulo está disponible solo para administradores en versión web.
        </Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.statusText}>Cargando reportes...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerWrap}>
        <Ionicons name="warning-outline" size={48} color={COLORS.danger} />
        <Text style={styles.statusText}>{error}</Text>
        <Pressable style={styles.retryBtn} onPress={loadReports}>
          <Ionicons name="refresh" size={18} color={COLORS.white} />
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View style={styles.header} entering={FadeIn.duration(300)}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.headerTitle}>Centro de Reportes</Text>
              <Text style={styles.headerSubtitle}>
                Análisis y métricas del sistema
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <ExportButtons
              onExportExcel={handleExportExcel}
              onExportPDF={handleExportPDF}
            />
            <Pressable
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.backButtonPressed,
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.backButtonText}>Volver</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Filters */}
        <Animated.View entering={FadeInDown.delay(50).duration(300)}>
          <DateRangeFilter
            value={dateRange}
            onChange={setDateRange}
            onApply={handleApplyFilter}
            onClear={handleClearFilter}
          />
        </Animated.View>

        {/* Stats Grid - 4 equal columns */}
        {overview && (
          <Animated.View
            style={styles.statsGrid}
            entering={FadeInDown.delay(100).duration(300)}
          >
            <StatCard
              icon="people"
              iconBg={COLORS.primaryLight}
              iconColor={COLORS.primary}
              value={overview.total_users}
              label="Usuarios Totales"
              subtitle={`${overview.active_users_last_30_days} activos (30d)`}
            />
            <StatCard
              icon="body"
              iconBg={COLORS.maleLight}
              iconColor={COLORS.male}
              value={overview.total_children}
              label={`${terminology.pluralCapitalized} Registrados`}
            />
            <StatCard
              icon="analytics"
              iconBg={COLORS.successLight}
              iconColor={COLORS.success}
              value={overview.total_evaluations}
              label="Evaluaciones"
              subtitle={`${overview.simulation_evaluations} simulaciones`}
            />
            <StatCard
              icon="warning"
              iconBg={COLORS.dangerLight}
              iconColor={COLORS.danger}
              value={overview.positive_evaluations}
              label="Casos Positivos"
              subtitle={`${((overview.positive_evaluations / Math.max(overview.total_evaluations, 1)) * 100).toFixed(1)}%`}
            />
          </Animated.View>
        )}

        {/* Main Grid - 2x2 layout */}
        <View style={styles.mainGrid}>
          {/* Row 1 */}
          <Animated.View
            style={styles.gridRow}
            entering={FadeInDown.delay(150).duration(300)}
          >
            {evaluations && (
              <SectionCard
                title="Distribución de Diagnósticos"
                subtitle={`${evaluations.total} evaluaciones`}
              >
                <DonutChart
                  data={diagnosisData}
                  centerValue={evaluations.total}
                  centerLabel="Total"
                />
              </SectionCard>
            )}
            {evaluations && (
              <SectionCard
                title="Niveles de Riesgo"
                subtitle={`Prob. promedio: ${evaluations.average_probability}%`}
              >
                <BarChart data={riskData} horizontal />
              </SectionCard>
            )}
          </Animated.View>

          {/* Row 2 */}
          <Animated.View
            style={styles.gridRow}
            entering={FadeInDown.delay(200).duration(300)}
          >
            {users && (
              <SectionCard
                title="Usuarios por Rol"
                subtitle={`${users.active_count} activos, ${users.inactive_count} inactivos`}
              >
                <BarChart data={roleData} horizontal />
              </SectionCard>
            )}
            {children && (
              <SectionCard
                title={`${terminology.pluralCapitalized} Registrados`}
                subtitle={`${children.with_consent} con consentimiento`}
              >
                <View style={styles.chartSubsection}>
                  <Text style={styles.chartSubtitle}>Por Género</Text>
                  <BarChart data={genderData} horizontal />
                </View>
                <View style={styles.chartSubsection}>
                  <Text style={styles.chartSubtitle}>Por Edad</Text>
                  <BarChart data={ageData} horizontal />
                </View>
              </SectionCard>
            )}
          </Animated.View>
        </View>

        {/* Trends - Full Width */}
        {trends && (
          <Animated.View entering={FadeInDown.delay(250).duration(300)}>
            <SectionCard title="Tendencias de Evaluaciones">
              <PeriodSelector value={trendPeriod} onChange={handlePeriodChange} />
              <View style={styles.trendsChart}>
                <BarChart data={trendsEvalData} horizontal={false} />
              </View>
            </SectionCard>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 48,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F7FA',
    gap: 16,
    padding: 32,
  },
  statusText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  backBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.md,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  logo: {
    width: 100,
    height: 40,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backButtonPressed: {
    backgroundColor: '#F1F5F9',
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1E293B',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  statSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    textAlign: 'center',
  },

  // Main Grid
  mainGrid: {
    gap: 20,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 20,
  },

  // Section Card
  sectionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionHeader: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  sectionContent: {},

  // Chart subsections
  chartSubsection: {
    marginTop: 12,
  },
  chartSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },

  // Trends
  trendsChart: {
    marginTop: 8,
    minHeight: 200,
  },

  // Period Selector
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 4,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  periodBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  periodBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  periodBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  periodBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
