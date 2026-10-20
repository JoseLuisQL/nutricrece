/**
 * API Client with automatic token refresh on 401 errors.
 */
import { useAuthStore } from '@stores/authStore';
import { appFetch, installMockBackendInterceptor } from './mockBackend';

installMockBackendInterceptor();

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

function getBaseUrlCandidates(): string[] {
  const configured = API_BASE_URL;
  const isWebRuntime = typeof window !== 'undefined';

  if (!isWebRuntime) {
    return [configured];
  }

  const runtimeHost = window.location.hostname;
  const runtimeProtocol = window.location.protocol;

  const candidates = [
    configured,
    `${runtimeProtocol}//${runtimeHost}:8000`,
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    `https://${runtimeHost}:8000`,
  ];

  return Array.from(new Set(candidates));
}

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

function isNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    message.includes('failed to fetch')
    || message.includes('network request failed')
    || message.includes('error de conexión')
  );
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

  const candidateUrls = endpoint.startsWith('http')
    ? [endpoint]
    : getBaseUrlCandidates().map((baseUrl) => `${baseUrl}${endpoint}`);

  const fetchOptions: RequestInit = {
    method,
    headers: requestHeaders,
  };

  if (body) {
    fetchOptions.body = isFormData ? (body as BodyInit) : JSON.stringify(body);
  }

  let lastNetworkError = 'Error de conexión';

  for (let i = 0; i < candidateUrls.length; i += 1) {
    const url = candidateUrls[i];

    try {
      let response = await appFetch(url, fetchOptions);

      if (response.status === 401 && !skipAuth) {
        const refreshed = await refreshTokenIfNeeded();

        if (refreshed) {
          const newToken = useAuthStore.getState().token;
          if (newToken) {
            requestHeaders['Authorization'] = `Bearer ${newToken}`;
            fetchOptions.headers = requestHeaders;
            response = await appFetch(url, fetchOptions);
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
      const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
      const isHttpTarget = url.startsWith('http://');

      if (isHttpsPage && isHttpTarget && isNetworkError(error)) {
        lastNetworkError = 'Bloqueo del navegador por seguridad (mixed content). Abre la app web en HTTP local o usa una API HTTPS.';
      } else {
        lastNetworkError = message;
      }

      if (!isNetworkError(error) || i === candidateUrls.length - 1) {
        return { data: null, error: lastNetworkError, status: 0 };
      }
    }
  }

  return { data: null, error: lastNetworkError, status: 0 };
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
