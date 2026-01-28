/**
 * Hook for proactive token refresh before expiration.
 */
import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@stores/authStore';

const TOKEN_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // Check every 5 minutes
const TOKEN_REFRESH_THRESHOLD_MS = 10 * 60 * 1000; // Refresh 10 minutes before expiry

function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isTokenExpiringSoon(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;

  const expiresAt = payload.exp * 1000;
  const now = Date.now();
  const timeUntilExpiry = expiresAt - now;

  return timeUntilExpiry < TOKEN_REFRESH_THRESHOLD_MS;
}

export function useTokenRefresh(): void {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { token, isAuthenticated, refreshTokens } = useAuthStore();

  const checkAndRefreshToken = useCallback(async () => {
    if (!isAuthenticated || !token) return;

    if (isTokenExpiringSoon(token)) {
      await refreshTokens();
    }
  }, [isAuthenticated, token, refreshTokens]);

  useEffect(() => {
    if (!isAuthenticated) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    checkAndRefreshToken();

    intervalRef.current = setInterval(checkAndRefreshToken, TOKEN_REFRESH_INTERVAL_MS);

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkAndRefreshToken();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      subscription.remove();
    };
  }, [isAuthenticated, checkAndRefreshToken]);
}
