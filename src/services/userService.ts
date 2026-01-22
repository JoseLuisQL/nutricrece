import type { AdminUser, AdminUsersListResponse, UserRole } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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

export type TechnicalUserRole = 'health_tech' | 'nutritionist' | 'researcher';

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: TechnicalUserRole;
}

export interface CreateUserResult {
  success: boolean;
  user?: AdminUser;
  error?: string;
}

export async function listUsers(
  token: string,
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

  const url = `${API_BASE_URL}/api/v1/admin/users?${queryParams.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Tu sesion ha expirado. Por favor, inicia sesion nuevamente.');
    }
    if (response.status === 403) {
      throw new Error('No tienes permisos para acceder a esta seccion.');
    }
    throw new Error('Error al cargar los usuarios');
  }

  return response.json();
}

export async function getUser(token: string, userId: string): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/users/${userId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Tu sesion ha expirado. Por favor, inicia sesion nuevamente.');
    }
    if (response.status === 403) {
      throw new Error('No tienes permisos para acceder a esta seccion.');
    }
    if (response.status === 404) {
      throw new Error('Usuario no encontrado.');
    }
    throw new Error('Error al cargar el usuario');
  }

  return response.json();
}

export async function deleteUser(token: string, userId: string): Promise<DeleteUserResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      return { success: false, error: 'Tu sesion ha expirado. Por favor, inicia sesion nuevamente.' };
    }
    if (response.status === 403) {
      return { success: false, error: 'No tienes permisos para eliminar usuarios.' };
    }
    if (response.status === 400) {
      const data = await response.json();
      return { success: false, error: data.detail || 'No se puede eliminar este usuario.' };
    }
    if (response.status === 404) {
      return { success: false, error: 'Usuario no encontrado.' };
    }
    return { success: false, error: 'Error al eliminar el usuario' };
  }

  return { success: true };
}

export async function createUser(
  token: string,
  userData: CreateUserRequest
): Promise<CreateUserResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/users`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      return { success: false, error: 'Tu sesion ha expirado. Por favor, inicia sesion nuevamente.' };
    }
    if (response.status === 403) {
      return { success: false, error: 'No tienes permisos para crear usuarios.' };
    }
    if (response.status === 400) {
      const data = await response.json();
      return { success: false, error: data.detail || 'Error en los datos proporcionados.' };
    }
    return { success: false, error: 'Error al crear el usuario' };
  }

  const user = await response.json();
  return { success: true, user };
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
  token: string,
  userId: string,
  userData: UpdateUserRequest
): Promise<UpdateUserResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/users/${userId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  if (!response.ok) {
    if (response.status === 401) {
      return { success: false, error: 'Tu sesion ha expirado. Por favor, inicia sesion nuevamente.' };
    }
    if (response.status === 403) {
      return { success: false, error: 'No tienes permisos para editar usuarios.' };
    }
    if (response.status === 400) {
      const data = await response.json();
      return { success: false, error: data.detail || 'Error en los datos proporcionados.' };
    }
    if (response.status === 404) {
      return { success: false, error: 'Usuario no encontrado.' };
    }
    return { success: false, error: 'Error al actualizar el usuario' };
  }

  const user = await response.json();
  return { success: true, user };
}
