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

/**
 * Diagnosis enumeration matching backend Diagnosis enum.
 */
export type Diagnosis = 'positive' | 'negative';

/**
 * Risk level enumeration matching backend RiskLevel enum.
 */
export type RiskLevel = 'very_low' | 'low' | 'medium' | 'high';

/**
 * Evaluation result type matching backend EvaluationResponse schema.
 */
export interface EvaluationResult {
  id: string;
  child_id: string;
  user_id: string | null;
  image_path: string;
  diagnosis: Diagnosis;
  probability: number;
  risk_level: RiskLevel;
  is_simulation: boolean;
  notes: string | null;
  evaluated_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * Response from GET /api/v1/evaluations endpoint.
 */
export interface EvaluationsListResponse {
  evaluations: EvaluationResult[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Admin user type matching backend AdminUserResponse schema.
 * Includes deleted_at for soft-deleted users.
 */
export interface AdminUser {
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
  deleted_at: string | null;
}

/**
 * Response from GET /api/v1/admin/users endpoint.
 */
export interface AdminUsersListResponse {
  users: AdminUser[];
  total: number;
  skip: number;
  limit: number;
}
