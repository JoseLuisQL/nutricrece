import { Platform } from 'react-native';
import type {
  EducationAdminContentResponse,
  EducationFaqItem,
  EducationGlossaryItem,
  EducationPublicContentResponse,
  EducationSourceItem,
  EducationVideoItem,
} from '@/types';
import { api } from './apiClient';

const EDUCATION_PUBLIC_CACHE_KEY = 'education_public_cache_v1';

interface AdminStatusResponse {
  message: string;
  version: number;
}

interface MethodUpdatePayload {
  title: string;
  intro_text: string;
  what_is_study: string;
  how_analysis_works: string;
  advantages_text: string;
  limitations_text: string;
  is_active: boolean;
  videos_enabled: boolean;
  faq_enabled: boolean;
  glossary_enabled: boolean;
  sources_enabled: boolean;
}

function getWebStorage(): Storage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

async function setCache(value: EducationPublicContentResponse): Promise<void> {
  const serialized = JSON.stringify(value);

  if (Platform.OS === 'web') {
    const storage = getWebStorage();
    storage?.setItem(EDUCATION_PUBLIC_CACHE_KEY, serialized);
    return;
  }

  const AsyncStorage = await import('@react-native-async-storage/async-storage');
  await AsyncStorage.default.setItem(EDUCATION_PUBLIC_CACHE_KEY, serialized);
}

async function getCache(): Promise<EducationPublicContentResponse | null> {
  let serialized: string | null = null;

  if (Platform.OS === 'web') {
    const storage = getWebStorage();
    serialized = storage?.getItem(EDUCATION_PUBLIC_CACHE_KEY) ?? null;
  } else {
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    serialized = await AsyncStorage.default.getItem(EDUCATION_PUBLIC_CACHE_KEY);
  }

  if (!serialized) return null;

  try {
    return JSON.parse(serialized) as EducationPublicContentResponse;
  } catch {
    return null;
  }
}

export async function getPublicEducationContent(): Promise<{
  data: EducationPublicContentResponse | null;
  source: 'network' | 'cache' | 'none';
  error?: string;
}> {
  const response = await api.get<EducationPublicContentResponse>('/api/v1/education/public');

  if (!response.error && response.data) {
    await setCache(response.data);
    return { data: response.data, source: 'network' };
  }

  const cached = await getCache();
  if (cached) {
    return { data: cached, source: 'cache', error: response.error ?? undefined };
  }

  const normalizedError = (response.error || '').toLowerCase();
  const friendlyError = normalizedError.includes('contenido educativo no está disponible')
    || normalizedError.includes('educational content is not available')
    ? 'El contenido educativo está temporalmente deshabilitado. Intenta nuevamente más tarde.'
    : response.error ?? 'No se pudo cargar el contenido.';

  return { data: null, source: 'none', error: friendlyError };
}

export async function getAdminEducationContent(
  _token: string
): Promise<EducationAdminContentResponse> {
  const response = await api.get<EducationAdminContentResponse>('/api/v1/admin/education');

  if (response.error || !response.data) {
    throw new Error(response.error || 'No se pudo cargar el contenido educativo.');
  }

  return response.data;
}

export async function updateEducationMethod(
  _token: string,
  payload: MethodUpdatePayload
): Promise<AdminStatusResponse> {
  const response = await api.put<AdminStatusResponse>('/api/v1/admin/education/method', payload);

  if (response.error || !response.data) {
    throw new Error(response.error || 'No se pudo actualizar el contenido educativo.');
  }

  return response.data;
}

export async function toggleEducationSection(
  _token: string,
  sectionKey: 'content' | 'videos' | 'faq' | 'glossary' | 'sources',
  isActive: boolean
): Promise<AdminStatusResponse> {
  const response = await api.patch<AdminStatusResponse>(`/api/v1/admin/education/sections/${sectionKey}`, {
    is_active: isActive,
  });

  if (response.error || !response.data) {
    throw new Error(response.error || 'No se pudo actualizar la sección.');
  }

  return response.data;
}

export async function createEducationVideo(
  _token: string,
  payload: Omit<EducationVideoItem, 'id' | 'created_at' | 'updated_at'>
): Promise<EducationVideoItem> {
  const response = await api.post<EducationVideoItem>('/api/v1/admin/education/videos', payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo crear el video.');
  return response.data;
}

export async function updateEducationVideo(
  _token: string,
  id: string,
  payload: Partial<Omit<EducationVideoItem, 'id' | 'created_at' | 'updated_at'>>
): Promise<EducationVideoItem> {
  const response = await api.put<EducationVideoItem>(`/api/v1/admin/education/videos/${id}`, payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo actualizar el video.');
  return response.data;
}

export async function deleteEducationVideo(_token: string, id: string): Promise<void> {
  const response = await api.delete<AdminStatusResponse>(`/api/v1/admin/education/videos/${id}`);
  if (response.error) throw new Error(response.error || 'No se pudo eliminar el video.');
}

export async function createEducationFaq(
  _token: string,
  payload: Omit<EducationFaqItem, 'id' | 'created_at' | 'updated_at'>
): Promise<EducationFaqItem> {
  const response = await api.post<EducationFaqItem>('/api/v1/admin/education/faqs', payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo crear la FAQ.');
  return response.data;
}

export async function updateEducationFaq(
  _token: string,
  id: string,
  payload: Partial<Omit<EducationFaqItem, 'id' | 'created_at' | 'updated_at'>>
): Promise<EducationFaqItem> {
  const response = await api.put<EducationFaqItem>(`/api/v1/admin/education/faqs/${id}`, payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo actualizar la FAQ.');
  return response.data;
}

export async function deleteEducationFaq(_token: string, id: string): Promise<void> {
  const response = await api.delete<AdminStatusResponse>(`/api/v1/admin/education/faqs/${id}`);
  if (response.error) throw new Error(response.error || 'No se pudo eliminar la FAQ.');
}

export async function createEducationGlossary(
  _token: string,
  payload: Omit<EducationGlossaryItem, 'id' | 'created_at' | 'updated_at'>
): Promise<EducationGlossaryItem> {
  const response = await api.post<EducationGlossaryItem>('/api/v1/admin/education/glossary', payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo crear el término.');
  return response.data;
}

export async function updateEducationGlossary(
  _token: string,
  id: string,
  payload: Partial<Omit<EducationGlossaryItem, 'id' | 'created_at' | 'updated_at'>>
): Promise<EducationGlossaryItem> {
  const response = await api.put<EducationGlossaryItem>(`/api/v1/admin/education/glossary/${id}`, payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo actualizar el término.');
  return response.data;
}

export async function deleteEducationGlossary(_token: string, id: string): Promise<void> {
  const response = await api.delete<AdminStatusResponse>(`/api/v1/admin/education/glossary/${id}`);
  if (response.error) throw new Error(response.error || 'No se pudo eliminar el término.');
}

export async function createEducationSource(
  _token: string,
  payload: Omit<EducationSourceItem, 'id' | 'created_at' | 'updated_at'>
): Promise<EducationSourceItem> {
  const response = await api.post<EducationSourceItem>('/api/v1/admin/education/sources', payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo crear la fuente.');
  return response.data;
}

export async function updateEducationSource(
  _token: string,
  id: string,
  payload: Partial<Omit<EducationSourceItem, 'id' | 'created_at' | 'updated_at'>>
): Promise<EducationSourceItem> {
  const response = await api.put<EducationSourceItem>(`/api/v1/admin/education/sources/${id}`, payload);
  if (response.error || !response.data) throw new Error(response.error || 'No se pudo actualizar la fuente.');
  return response.data;
}

export async function deleteEducationSource(_token: string, id: string): Promise<void> {
  const response = await api.delete<AdminStatusResponse>(`/api/v1/admin/education/sources/${id}`);
  if (response.error) throw new Error(response.error || 'No se pudo eliminar la fuente.');
}
