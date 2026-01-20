/**
 * Hook for detecting network connection state.
 */
import { useEffect, useState, useCallback } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkState {
  /** Whether the device is connected to the internet */
  isConnected: boolean;
  /** Whether the connection type is WiFi or cellular */
  isInternetReachable: boolean | null;
  /** Connection type (wifi, cellular, etc.) */
  type: string;
  /** Whether the network state is being loaded */
  isLoading: boolean;
}

/**
 * Hook to monitor network connection state.
 * Automatically subscribes to network state changes.
 *
 * @returns Network state object with connection status
 */
export function useNetworkState(): NetworkState {
  const [networkState, setNetworkState] = useState<NetworkState>({
    isConnected: true,
    isInternetReachable: null,
    type: 'unknown',
    isLoading: true,
  });

  const handleNetworkChange = useCallback((state: NetInfoState) => {
    setNetworkState({
      isConnected: state.isConnected ?? false,
      isInternetReachable: state.isInternetReachable,
      type: state.type,
      isLoading: false,
    });
  }, []);

  useEffect(() => {
    // Fetch initial network state
    NetInfo.fetch().then(handleNetworkChange);

    // Subscribe to network state changes
    const unsubscribe = NetInfo.addEventListener(handleNetworkChange);

    return () => {
      unsubscribe();
    };
  }, [handleNetworkChange]);

  return networkState;
}
