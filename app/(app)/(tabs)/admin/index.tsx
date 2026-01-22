import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Spinner } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  Layout,
} from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import { listUsers, deleteUser } from '@services/userService';
import type { AdminUser, UserRole } from '@/types';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
};

const ROLE_CONFIG: Record<UserRole, { label: string; color: string; bgColor: string }> = {
  admin: { label: 'Administrador', color: COLORS.purple, bgColor: COLORS.purpleLight },
  parent: { label: 'Padre/Madre', color: COLORS.primary, bgColor: COLORS.primaryLight },
  health_tech: { label: 'Tecnico de Salud', color: COLORS.info, bgColor: COLORS.infoLight },
  nutritionist: { label: 'Nutricionista', color: COLORS.success, bgColor: COLORS.successLight },
  researcher: { label: 'Investigador', color: COLORS.warning, bgColor: COLORS.warningLight },
};

const PAGE_SIZE = 10;

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Role Badge Component
interface RoleBadgeProps {
  role: UserRole;
}

const RoleBadge = memo(function RoleBadge({ role }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  return (
    <View style={[styles.roleBadge, { backgroundColor: config.bgColor }]}>
      <Text style={[styles.roleBadgeText, { color: config.color }]}>{config.label}</Text>
    </View>
  );
});

// Status Badge Component
interface StatusBadgeProps {
  isActive: boolean;
  isDeleted: boolean;
}

const StatusBadge = memo(function StatusBadge({ isActive, isDeleted }: StatusBadgeProps) {
  if (isDeleted) {
    return (
      <View style={[styles.statusBadge, { backgroundColor: COLORS.dangerLight }]}>
        <View style={[styles.statusDot, { backgroundColor: COLORS.danger }]} />
        <Text style={[styles.statusText, { color: COLORS.danger }]}>Eliminado</Text>
      </View>
    );
  }
  if (isActive) {
    return (
      <View style={[styles.statusBadge, { backgroundColor: COLORS.successLight }]}>
        <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
        <Text style={[styles.statusText, { color: COLORS.success }]}>Activo</Text>
      </View>
    );
  }
  return (
    <View style={[styles.statusBadge, { backgroundColor: COLORS.warningLight }]}>
      <View style={[styles.statusDot, { backgroundColor: COLORS.warning }]} />
      <Text style={[styles.statusText, { color: COLORS.warning }]}>Inactivo</Text>
    </View>
  );
});

// Filter Chip Component
interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

const FilterChip = memo(function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.filterChip,
        selected && styles.filterChipSelected,
        pressed && styles.filterChipPressed
      ]}
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
});

// User Row Component
interface UserRowProps {
  user: AdminUser;
  delay?: number;
  onView: () => void;
  onDelete: () => void;
}

const UserRow = memo(function UserRow({ user, delay = 0, onView, onDelete }: UserRowProps) {
  const initials = `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase();
  const isDeleted = user.deleted_at !== null;

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(300)}
      layout={Layout.springify()}
    >
      <View style={[styles.tableRow, isDeleted && styles.tableRowDeleted]}>
        {/* User Info Cell */}
        <View style={styles.userInfoCell}>
          <View style={[styles.avatar, isDeleted && styles.avatarDeleted]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={[styles.userName, isDeleted && styles.textDeleted]}>
              {user.first_name} {user.last_name}
            </Text>
            <Text style={styles.userEmail}>{user.email}</Text>
          </View>
        </View>

        {/* Role Cell */}
        <View style={styles.roleCell}>
          <RoleBadge role={user.role} />
        </View>

        {/* Date Cell */}
        <View style={styles.dateCell}>
          <Text style={styles.dateText}>{formatDate(user.created_at)}</Text>
        </View>

        {/* Status Cell */}
        <View style={styles.statusCell}>
          <StatusBadge isActive={user.is_active} isDeleted={isDeleted} />
        </View>

        {/* Actions Cell */}
        <View style={styles.actionsCell}>
          <Pressable
            style={({ pressed }) => [styles.actionButton, pressed && styles.actionButtonPressed]}
            onPress={onView}
          >
            <Ionicons name="eye-outline" size={18} color={COLORS.primary} />
          </Pressable>
          {!isDeleted && (
            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionButtonDanger,
                pressed && styles.actionButtonDangerPressed
              ]}
              onPress={onDelete}
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          )}
        </View>
      </View>
    </Animated.View>
  );
});

// Pagination Component
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination = memo(function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const pages = useMemo(() => {
    if (totalPages <= 1) return [];

    const result: (number | string)[] = [];
    const showEllipsisStart = currentPage > 3;
    const showEllipsisEnd = currentPage < totalPages - 2;

    result.push(1);

    if (showEllipsisStart) {
      result.push('...');
    }

    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      if (!result.includes(i)) {
        result.push(i);
      }
    }

    if (showEllipsisEnd) {
      result.push('...');
    }

    if (totalPages > 1 && !result.includes(totalPages)) {
      result.push(totalPages);
    }

    return result;
  }, [currentPage, totalPages]);

  if (totalPages <= 1) return null;

  return (
    <View style={styles.pagination}>
      <Pressable
        style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]}
        onPress={() => currentPage > 1 && onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <Ionicons name="chevron-back" size={16} color={currentPage === 1 ? COLORS.border : COLORS.textSecondary} />
      </Pressable>

      {pages.map((page, index) => (
        typeof page === 'number' ? (
          <Pressable
            key={index}
            style={[styles.paginationNumber, currentPage === page && styles.paginationNumberActive]}
            onPress={() => onPageChange(page)}
          >
            <Text style={[styles.paginationNumberText, currentPage === page && styles.paginationNumberTextActive]}>
              {page}
            </Text>
          </Pressable>
        ) : (
          <Text key={index} style={styles.paginationEllipsis}>...</Text>
        )
      ))}

      <Pressable
        style={[styles.paginationButton, currentPage === totalPages && styles.paginationButtonDisabled]}
        onPress={() => currentPage < totalPages && onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        <Ionicons name="chevron-forward" size={16} color={currentPage === totalPages ? COLORS.border : COLORS.textSecondary} />
      </Pressable>
    </View>
  );
});

// Empty State Component
function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <Animated.View style={styles.emptyState} entering={FadeIn.duration(400)}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="people-outline" size={48} color={COLORS.primary} />
      </View>
      <Text style={styles.emptyTitle}>
        {hasFilters ? 'No se encontraron usuarios' : 'No hay usuarios'}
      </Text>
      <Text style={styles.emptyDescription}>
        {hasFilters
          ? 'Intenta con otros filtros o terminos de busqueda.'
          : 'Los usuarios registrados apareceran aqui.'}
      </Text>
    </Animated.View>
  );
}

// Access Denied Component
function AccessDenied() {
  return (
    <View style={styles.accessDeniedContainer}>
      <View style={styles.accessDeniedCard}>
        <View style={styles.accessDeniedIconContainer}>
          <Ionicons name="lock-closed" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.accessDeniedTitle}>Acceso Restringido</Text>
        <Text style={styles.accessDeniedDescription}>
          Esta seccion esta disponible solo para administradores en la version web.
        </Text>
        <Pressable
          style={styles.accessDeniedButton}
          onPress={() => router.push('/(app)/(tabs)/home')}
        >
          <Text style={styles.accessDeniedButtonText}>Volver al Inicio</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function UsersListScreen() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | null>(null);
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | null>(null);
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const { token, user } = useAuthStore();

  const isAdmin = user?.role === 'admin';
  const isWebPlatform = Platform.OS === 'web';

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const fetchUsers = useCallback(async () => {
    if (!token || !isAdmin) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await listUsers(token, {
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        role: roleFilter || undefined,
        is_active: statusFilter === 'active' ? true : statusFilter === 'inactive' ? false : undefined,
        include_deleted: includeDeleted,
        search: searchQuery || undefined,
      });

      setUsers(response.users);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los usuarios');
    } finally {
      setIsLoading(false);
    }
  }, [token, isAdmin, currentPage, roleFilter, statusFilter, includeDeleted, searchQuery]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [roleFilter, statusFilter, includeDeleted, searchQuery]);

  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleViewUser = useCallback((userId: string) => {
    // For now, show an alert with user details
    // Future: navigate to user detail screen
    const selectedUser = users.find(u => u.id === userId);
    if (selectedUser) {
      Alert.alert(
        'Detalle de Usuario',
        `Nombre: ${selectedUser.first_name} ${selectedUser.last_name}\nEmail: ${selectedUser.email}\nRol: ${ROLE_CONFIG[selectedUser.role].label}\nEstado: ${selectedUser.is_active ? 'Activo' : 'Inactivo'}\nRegistrado: ${formatDate(selectedUser.created_at)}`,
        [{ text: 'Cerrar' }]
      );
    }
  }, [users]);

  const handleDeleteUser = useCallback((userId: string) => {
    const selectedUser = users.find(u => u.id === userId);
    if (!selectedUser) return;

    Alert.alert(
      'Eliminar Usuario',
      `¿Estas seguro de que deseas eliminar a ${selectedUser.first_name} ${selectedUser.last_name}?\n\nEsta accion no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteUser(token!, userId);
            if (result.success) {
              Alert.alert('Usuario Eliminado', 'El usuario ha sido eliminado correctamente.');
              fetchUsers();
            } else {
              Alert.alert('Error', result.error || 'No se pudo eliminar el usuario.');
            }
          },
        },
      ]
    );
  }, [users, token, fetchUsers]);

  // Show access denied for non-admin or non-web
  if (!isWebPlatform || !isAdmin) {
    return <AccessDenied />;
  }

  const hasFilters = searchQuery.length > 0 || roleFilter !== null || statusFilter !== null;

  return (
    <View style={styles.webContainer}>
      <Animated.View style={styles.webCard} entering={FadeIn.duration(400)}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="people" size={24} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.title}>Gestion de Usuarios</Text>
              <Text style={styles.subtitle}>
                {total} {total === 1 ? 'usuario' : 'usuarios'} registrados
              </Text>
            </View>
          </View>
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
            onPress={() => router.push('/(app)/(tabs)/admin/new-user')}
          >
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.addButtonText}>Nuevo Usuario</Text>
          </Pressable>
        </View>

        {/* Search and Filters */}
        <Animated.View style={styles.filtersContainer} entering={FadeInDown.delay(100).duration(300)}>
          {/* Search Input */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={COLORS.gray} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por nombre o email..."
              placeholderTextColor={COLORS.gray}
              value={searchQuery}
              onChangeText={handleSearch}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.gray} />
              </Pressable>
            )}
          </View>

          {/* Filter Chips */}
          <View style={styles.filtersRow}>
            <Text style={styles.filterLabel}>Rol:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterChipsContainer}>
                <FilterChip
                  label="Todos"
                  selected={roleFilter === null}
                  onPress={() => setRoleFilter(null)}
                />
                <FilterChip
                  label="Padre/Madre"
                  selected={roleFilter === 'parent'}
                  onPress={() => setRoleFilter('parent')}
                />
                <FilterChip
                  label="Tecnico de Salud"
                  selected={roleFilter === 'health_tech'}
                  onPress={() => setRoleFilter('health_tech')}
                />
                <FilterChip
                  label="Nutricionista"
                  selected={roleFilter === 'nutritionist'}
                  onPress={() => setRoleFilter('nutritionist')}
                />
                <FilterChip
                  label="Investigador"
                  selected={roleFilter === 'researcher'}
                  onPress={() => setRoleFilter('researcher')}
                />
                <FilterChip
                  label="Admin"
                  selected={roleFilter === 'admin'}
                  onPress={() => setRoleFilter('admin')}
                />
              </View>
            </ScrollView>
          </View>

          <View style={styles.filtersRow}>
            <Text style={styles.filterLabel}>Estado:</Text>
            <View style={styles.filterChipsContainer}>
              <FilterChip
                label="Todos"
                selected={statusFilter === null}
                onPress={() => setStatusFilter(null)}
              />
              <FilterChip
                label="Activos"
                selected={statusFilter === 'active'}
                onPress={() => setStatusFilter('active')}
              />
              <FilterChip
                label="Inactivos"
                selected={statusFilter === 'inactive'}
                onPress={() => setStatusFilter('inactive')}
              />
            </View>

            <Pressable
              style={[styles.toggleButton, includeDeleted && styles.toggleButtonActive]}
              onPress={() => setIncludeDeleted(!includeDeleted)}
            >
              <Ionicons
                name={includeDeleted ? 'checkbox' : 'square-outline'}
                size={18}
                color={includeDeleted ? COLORS.primary : COLORS.gray}
              />
              <Text style={[styles.toggleText, includeDeleted && styles.toggleTextActive]}>
                Incluir eliminados
              </Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Content */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Spinner size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Cargando usuarios...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <View style={styles.errorIconContainer}>
              <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
            </View>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={fetchUsers}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : users.length === 0 ? (
          <EmptyState hasFilters={hasFilters} />
        ) : (
          <Animated.View style={styles.tableContainer} entering={FadeInDown.delay(200).duration(300)}>
            {/* Table Header */}
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, styles.userInfoCell]}>Usuario</Text>
              <Text style={[styles.tableHeaderCell, styles.roleCell]}>Rol</Text>
              <Text style={[styles.tableHeaderCell, styles.dateCell]}>Fecha Registro</Text>
              <Text style={[styles.tableHeaderCell, styles.statusCell]}>Estado</Text>
              <Text style={[styles.tableHeaderCell, styles.actionsCell]}>Acciones</Text>
            </View>

            {/* Table Body */}
            <ScrollView style={styles.tableBody} showsVerticalScrollIndicator={false}>
              {users.map((user, index) => (
                <UserRow
                  key={user.id}
                  user={user}
                  delay={index * 50}
                  onView={() => handleViewUser(user.id)}
                  onDelete={() => handleDeleteUser(user.id)}
                />
              ))}
            </ScrollView>

            {/* Pagination */}
            <View style={styles.paginationContainer}>
              <Text style={styles.paginationInfo}>
                Mostrando {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, total)} de {total}
              </Text>
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </View>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    padding: 32,
  },
  webCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  filtersContainer: {
    marginBottom: 24,
    gap: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    outlineStyle: 'none',
  } as any,
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    minWidth: 50,
  },
  filterChipsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
  },
  filterChipPressed: {
    opacity: 0.8,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.primary,
  },
  filterChipTextSelected: {
    color: COLORS.white,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.primaryLight,
  },
  toggleText: {
    fontSize: 12,
    color: COLORS.gray,
  },
  toggleTextActive: {
    color: COLORS.primary,
    fontWeight: '500',
  },
  tableContainer: {
    flex: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.grayLight,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  tableBody: {
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tableRowDeleted: {
    backgroundColor: COLORS.grayLight,
    opacity: 0.7,
  },
  userInfoCell: {
    flex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarDeleted: {
    backgroundColor: COLORS.gray,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  textDeleted: {
    textDecorationLine: 'line-through',
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleCell: {
    flex: 2,
    alignItems: 'flex-start',
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateCell: {
    flex: 1.5,
  },
  dateText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  statusCell: {
    flex: 1.5,
    alignItems: 'flex-start',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsCell: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonPressed: {
    backgroundColor: COLORS.primary,
  },
  actionButtonDanger: {
    backgroundColor: COLORS.dangerLight,
  },
  actionButtonDangerPressed: {
    backgroundColor: COLORS.danger,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 16,
  },
  paginationInfo: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  paginationButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.grayLight,
  },
  paginationButtonDisabled: {
    opacity: 0.5,
  },
  paginationNumber: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationNumberActive: {
    backgroundColor: COLORS.primary,
  },
  paginationNumberText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  paginationNumberTextActive: {
    color: COLORS.white,
  },
  paginationEllipsis: {
    fontSize: 13,
    color: COLORS.textSecondary,
    paddingHorizontal: 4,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: 16,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    gap: 16,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  accessDeniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: COLORS.primaryLight,
  },
  accessDeniedCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 48,
    alignItems: 'center',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  accessDeniedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  accessDeniedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  accessDeniedDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  accessDeniedButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 28,
  },
  accessDeniedButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
