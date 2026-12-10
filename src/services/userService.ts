import type { AdminUser, AdminUsersListResponse, UserRole } from '@/types';
import { api } from './apiClient';

export interface ListUsersParams {
  skip?: number;
  limit?: number;
  role?: UserRole;
  is_active?: boolean;
  include_deleted?: boolean;
  search?: string;
}

export interface DeleteUserResult {
  success: boolean;
  error?: string;
}

export type CreatableUserRole = 'parent' | 'health_tech' | 'nutritionist' | 'researcher';

/** @deprecated Use CreatableUserRole. */
export type TechnicalUserRole = CreatableUserRole;

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: CreatableUserRole;
}

export interface CreateUserResult {
  success: boolean;
  user?: AdminUser;
  error?: string;
}

export async function listUsers(
  _token: string,
  params: ListUsersParams = {}
): Promise<AdminUsersListResponse> {
  const queryParams = new URLSearchParams();

  if (params.skip !== undefined) {
    queryParams.append('skip', params.skip.toString());
  }
  if (params.limit !== undefined) {
    queryParams.append('limit', params.limit.toString());
  }
  if (params.role) {
    queryParams.append('role', params.role);
  }
  if (params.is_active !== undefined) {
    queryParams.append('is_active', params.is_active.toString());
  }
  if (params.include_deleted !== undefined) {
    queryParams.append('include_deleted', params.include_deleted.toString());
  }
  if (params.search) {
    queryParams.append('search', params.search);
  }

  const endpoint = `/api/v1/admin/users?${queryParams.toString()}`;
  const response = await api.get<AdminUsersListResponse>(endpoint);

  if (response.error) {
    throw new Error(response.error);
  }

  return response.data!;
}

export async function getUser(_token: string, userId: string): Promise<AdminUser> {
  const response = await api.get<AdminUser>(`/api/v1/admin/users/${userId}`);

  if (response.error) {
    throw new Error(response.error);
  }

  return response.data!;
}

export async function deleteUser(_token: string, userId: string): Promise<DeleteUserResult> {
  const response = await api.delete<void>(`/api/v1/admin/users/${userId}`);

  if (response.error) {
    return { success: false, error: response.error };
  }

  return { success: true };
}

export async function createUser(
  _token: string,
  userData: CreateUserRequest
): Promise<CreateUserResult> {
  const response = await api.post<AdminUser>('/api/v1/admin/users', userData);

  if (response.error) {
    return { success: false, error: response.error };
  }

  return { success: true, user: response.data! };
}

export interface UpdateUserRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  is_active?: boolean;
}

export interface UpdateUserResult {
  success: boolean;
  user?: AdminUser;
  error?: string;
}

export async function updateUser(
  _token: string,
  userId: string,
  userData: UpdateUserRequest
): Promise<UpdateUserResult> {
  const response = await api.put<AdminUser>(`/api/v1/admin/users/${userId}`, userData);

  if (response.error) {
    return { success: false, error: response.error };
  }

  return { success: true, user: response.data! };
}
