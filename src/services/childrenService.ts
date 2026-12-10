import type { Child, ChildrenListResponse } from '@/types';
import { useAuthStore } from '@stores/authStore';
import { api, API_BASE_URL } from './apiClient';
import { appFetch } from './mockBackend';

const CHILDREN_PAGE_SIZE = 100;
const MAX_CHILDREN_PAGES = 100;

export interface FetchAllChildrenResult {
  children: Child[];
  total: number;
  error: string | null;
}

export interface ChildrenImportRowError {
  row: number;
  message: string;
}

export interface ChildrenImportResponse {
  total_rows: number;
  created_count: number;
  updated_count: number;
  error_count: number;
  errors: ChildrenImportRowError[];
}

export interface ChildrenImportResult {
  success: boolean;
  result?: ChildrenImportResponse;
  error?: string;
}

export interface TemplateDownloadResult {
  success: boolean;
  blob?: Blob;
  filename?: string;
  error?: string;
}

export interface NativeImportFile {
  uri: string;
  name: string;
  type?: string;
}

/**
 * Fetch every active child using API pagination instead of relying on the
 * backend's small default page size.
 */
export async function fetchAllChildren(): Promise<FetchAllChildrenResult> {
  const children: Child[] = [];
  let total = 0;
  let skip = 0;

  for (let page = 0; page < MAX_CHILDREN_PAGES; page += 1) {
    const response = await api.get<ChildrenListResponse>(
      `/api/v1/children?skip=${skip}&limit=${CHILDREN_PAGE_SIZE}`
    );

    if (response.error || !response.data) {
      return {
        children: [],
        total: 0,
        error: response.error || 'No se pudieron cargar los registros.',
      };
    }

    const pageData = response.data;
    children.push(...pageData.children);
    total = pageData.total;

    if (
      children.length >= total
      || pageData.children.length < CHILDREN_PAGE_SIZE
    ) {
      break;
    }

    skip += pageData.children.length;
  }

  return { children, total, error: null };
}

export async function importChildrenFile(
  file: File | NativeImportFile
): Promise<ChildrenImportResult> {
  const formData = new FormData();

  const isWebFile = typeof File !== 'undefined' && file instanceof File;
  if (isWebFile) {
    formData.append('file', file);
  } else {
    const nativeFile = file as NativeImportFile;
    formData.append('file', {
      uri: nativeFile.uri,
      name: nativeFile.name,
      type: nativeFile.type || 'application/octet-stream',
    } as unknown as Blob);
  }

  const response = await api.postForm<ChildrenImportResponse>(
    '/api/v1/children/import',
    formData
  );

  if (response.error || !response.data) {
    return {
      success: false,
      error: response.error || 'No se pudo importar el archivo.',
    };
  }

  return { success: true, result: response.data };
}

function filenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null;
  const match = /filename\*?=(?:UTF-8''|\")?([^\";]+)/i.exec(disposition);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export async function downloadChildrenImportTemplate(): Promise<TemplateDownloadResult> {
  const token = useAuthStore.getState().token;

  try {
    const response = await appFetch(
      `${API_BASE_URL}/api/v1/children/import-template?format=xlsx`,
      {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );

    if (!response.ok) {
      let message = 'No se pudo descargar la plantilla.';
      try {
        const data = await response.json();
        if (data.detail) message = data.detail;
      } catch {
        // Keep the default message.
      }
      return { success: false, error: message };
    }

    const blob = await response.blob();
    const filename = filenameFromDisposition(response.headers.get('content-disposition'))
      || 'plantilla_ninos.xlsx';

    return { success: true, blob, filename };
  } catch {
    return { success: false, error: 'No se pudo descargar la plantilla.' };
  }
}
