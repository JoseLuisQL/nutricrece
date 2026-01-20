/**
 * Sync indicator component showing offline sync status.
 */
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

export interface SyncIndicatorProps {
  /** Whether sync is in progress */
  isSyncing: boolean;
  /** Number of pending items to sync */
  pendingCount: number;
  /** Whether the device is online */
  isOnline: boolean;
  /** Callback when indicator is pressed */
  onPress?: () => void;
}

/**
 * Compact sync status indicator component.
 * Shows sync status and pending count in a pill-shaped badge.
 */
export function SyncIndicator({
  isSyncing,
  pendingCount,
  isOnline,
  onPress,
}: SyncIndicatorProps) {
  // Don't show if everything is synced and online
  if (pendingCount === 0 && isOnline && !isSyncing) {
    return null;
  }

  const getStatusColor = () => {
    if (!isOnline) return '#999999';
    if (isSyncing) return '#2196F3';
    if (pendingCount > 0) return '#FF9800';
    return '#4CAF50';
  };

  const getStatusIcon = (): React.ComponentProps<typeof Feather>['name'] => {
    if (!isOnline) return 'wifi-off';
    if (isSyncing) return 'refresh-cw';
    if (pendingCount > 0) return 'cloud-off';
    return 'cloud';
  };

  const getStatusText = () => {
    if (!isOnline) return 'Sin conexion';
    if (isSyncing) return 'Sincronizando...';
    if (pendingCount > 0) return `${pendingCount} pendiente${pendingCount > 1 ? 's' : ''}`;
    return 'Sincronizado';
  };

  const color = getStatusColor();

  return (
    <Pressable
      style={[styles.container, { borderColor: color }]}
      onPress={onPress}
    >
      {isSyncing ? (
        <ActivityIndicator size="small" color={color} style={styles.icon} />
      ) : (
        <Feather name={getStatusIcon()} size={14} color={color} style={styles.icon} />
      )}
      <Text style={[styles.text, { color }]}>{getStatusText()}</Text>
      {pendingCount > 0 && !isSyncing && (
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={styles.badgeText}>{pendingCount}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  icon: {
    marginRight: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
