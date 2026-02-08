import { api, API_BASE_URL } from './apiClient';
import { useAuthStore } from '@stores/authStore';

export interface OverviewReport {
  total_users: number;
  total_children: number;
  total_evaluations: number;
  positive_evaluations: number;
  negative_evaluations: number;
  simulation_evaluations: number;
  active_users_last_30_days: number;
}

export interface DiagnosisCount {
  positive: number;
  negative: number;
}

export interface RiskLevelCount {
  very_low: number;
  low: number;
  medium: number;
  high: number;
}

export interface MonthlyCount {
  month: string;
  count: number;
}

export interface EvaluationsReport {
  by_diagnosis: DiagnosisCount;
  by_risk_level: RiskLevelCount;
  by_month: MonthlyCount[];
  average_probability: number;
  total: number;
}

export interface RoleCount {
  parent: number;
  health_tech: number;
  nutritionist: number;
  researcher: number;
  admin: number;
}

export interface UsersReport {
  by_role: RoleCount;
  active_count: number;
  inactive_count: number;
  new_users_last_30_days: number;
  total: number;
}

export interface GenderCount {
  male: number;
  female: number;
  other: number;
}

export interface AgeGroupCount {
  range: string;
  count: number;
}

export interface ChildrenReport {
  total: number;
  by_gender: GenderCount;
  by_age_group: AgeGroupCount[];
  with_consent: number;
}

export interface PeriodCount {
  date: string;
  count: number;
}

export interface TrendsReport {
  evaluations_by_period: PeriodCount[];
  registrations_by_period: PeriodCount[];
  period_type: string;
}

export type TrendPeriod = 'day' | 'week' | 'month';

export async function getOverviewReport(): Promise<OverviewReport> {
  const response = await api.get<OverviewReport>('/api/v1/reports/overview');
  if (response.error || !response.data) {
    throw new Error(response.error || 'Error al obtener reporte general');
  }
  return response.data;
}

export async function getEvaluationsReport(): Promise<EvaluationsReport> {
  const response = await api.get<EvaluationsReport>('/api/v1/reports/evaluations');
  if (response.error || !response.data) {
    throw new Error(response.error || 'Error al obtener reporte de evaluaciones');
  }
  return response.data;
}

export async function getUsersReport(): Promise<UsersReport> {
  const response = await api.get<UsersReport>('/api/v1/reports/users');
  if (response.error || !response.data) {
    throw new Error(response.error || 'Error al obtener reporte de usuarios');
  }
  return response.data;
}

export async function getChildrenReport(): Promise<ChildrenReport> {
  const response = await api.get<ChildrenReport>('/api/v1/reports/children');
  if (response.error || !response.data) {
    throw new Error(response.error || 'Error al obtener reporte de niños');
  }
  return response.data;
}

export async function getTrendsReport(
  period: TrendPeriod = 'month'
): Promise<TrendsReport> {
  const response = await api.get<TrendsReport>(
    `/api/v1/reports/trends?period=${period}`
  );
  if (response.error || !response.data) {
    throw new Error(response.error || 'Error al obtener tendencias');
  }
  return response.data;
}

export interface DateRangeParams {
  dateFrom?: string | null;
  dateTo?: string | null;
}

function buildExportUrl(
  endpoint: string,
  params: DateRangeParams
): string {
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  
  if (params.dateFrom) {
    url.searchParams.set('date_from', params.dateFrom);
  }
  if (params.dateTo) {
    url.searchParams.set('date_to', params.dateTo);
  }
  
  return url.toString();
}

export async function exportToExcel(params: DateRangeParams = {}): Promise<void> {
  const token = useAuthStore.getState().token;
  const url = buildExportUrl('/api/v1/reports/export/excel', params);
  
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  
  if (!response.ok) {
    throw new Error('Error al exportar a Excel');
  }
  
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `reporte_nutricrece_${new Date().toISOString().split('T')[0]}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(downloadUrl);
}

export async function exportToPDF(params: DateRangeParams = {}): Promise<void> {
  const token = useAuthStore.getState().token;
  const url = buildExportUrl('/api/v1/reports/export/pdf', params);
  
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  
  if (!response.ok) {
    throw new Error('Error al exportar a PDF');
  }
  
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `reporte_nutricrece_${new Date().toISOString().split('T')[0]}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(downloadUrl);
}
