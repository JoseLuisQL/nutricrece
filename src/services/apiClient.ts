/**
 * API Client with automatic token refresh on 401 errors.
 */
import { useAuthStore } from '@stores/authStore';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface RequestOptions {
  method?: RequestMethod;
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  isFormData?: boolean;
}

interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function refreshTokenIfNeeded(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = useAuthStore.getState().refreshTokens();

  try {
    const result = await refreshPromise;
    return result;
  } finally {
    isRefreshing = false;
    refreshPromise = null;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    isFormData = false,
  } = options;

  const { token } = useAuthStore.getState();

  const requestHeaders: Record<string, string> = {
    ...headers,
  };

  if (!isFormData) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth && token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const fetchOptions: RequestInit = {
    method,
    headers: requestHeaders,
  };

  if (body) {
    fetchOptions.body = isFormData ? (body as BodyInit) : JSON.stringify(body);
  }

  try {
    let response = await fetch(url, fetchOptions);

    if (response.status === 401 && !skipAuth) {
      const refreshed = await refreshTokenIfNeeded();

      if (refreshed) {
        const newToken = useAuthStore.getState().token;
        if (newToken) {
          requestHeaders['Authorization'] = `Bearer ${newToken}`;
          fetchOptions.headers = requestHeaders;
          response = await fetch(url, fetchOptions);
        }
      } else {
        useAuthStore.getState().logout();
        return {
          data: null,
          error: 'Sesión expirada. Por favor, inicia sesión nuevamente.',
          status: 401,
        };
      }
    }

    if (!response.ok) {
      let errorMessage = `Error ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorMessage;
      } catch {
        // Keep default error message
      }
      return { data: null, error: errorMessage, status: response.status };
    }

    const data = await response.json() as T;
    return { data, error: null, status: response.status };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error de conexión';
    return { data: null, error: message, status: 0 };
  }
}

export const api = {
  get: <T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'PUT', body }),

  patch: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'PATCH', body }),

  delete: <T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),

  postForm: <T>(endpoint: string, formData: FormData, options?: Omit<RequestOptions, 'method' | 'body' | 'isFormData'>) =>
    apiRequest<T>(endpoint, { ...options, method: 'POST', body: formData, isFormData: true }),
};

export { API_BASE_URL };
