/**
 * User role enumeration matching backend UserRole.
 */
export type UserRole =
  | 'parent'
  | 'health_tech'
  | 'nutritionist'
  | 'researcher'
  | 'admin';

/**
 * User type matching backend UserResponse schema.
 */
export interface User {
  id: string;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  is_active: boolean;
  consent_given: boolean;
  consent_date: string | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Authentication tokens from login/refresh endpoints.
 */
export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

/**
 * Gender enumeration matching backend Gender enum.
 */
export type Gender = 'male' | 'female' | 'other';

/**
 * Child type matching backend ChildResponse schema.
 */
export interface Child {
  id: string;
  parent_id: string;
  name: string;
  birth_date: string;
  gender: Gender;
  is_active: boolean;
  consent_given: boolean;
  consent_date: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Response from GET /api/v1/children endpoint.
 */
export interface ChildrenListResponse {
  children: Child[];
  total: number;
  skip: number;
  limit: number;
}
