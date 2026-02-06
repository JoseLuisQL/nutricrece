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

export interface EducationMethodSection {
  key: 'what_is_study' | 'how_analysis_works' | 'advantages' | 'limitations';
  title: string;
  content: string;
}

export interface EducationVideoItem {
  id: string;
  title: string;
  description: string | null;
  external_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EducationFaqItem {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EducationGlossaryItem {
  id: string;
  term: string;
  definition: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EducationSourceItem {
  id: string;
  title: string;
  citation: string | null;
  external_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EducationPublicContentResponse {
  title: string;
  intro_text: string;
  method_sections: EducationMethodSection[];
  videos_enabled: boolean;
  faq_enabled: boolean;
  glossary_enabled: boolean;
  sources_enabled: boolean;
  videos: EducationVideoItem[];
  faqs: EducationFaqItem[];
  glossary_terms: EducationGlossaryItem[];
  sources: EducationSourceItem[];
  version: number;
  updated_at: string;
}

export interface EducationAdminContentResponse {
  id: string;
  title: string;
  intro_text: string;
  what_is_study: string;
  how_analysis_works: string;
  advantages_text: string;
  limitations_text: string;
  is_active: boolean;
  videos_enabled: boolean;
  faq_enabled: boolean;
  glossary_enabled: boolean;
  sources_enabled: boolean;
  version: number;
  published_at: string;
  updated_at: string;
  videos: EducationVideoItem[];
  faqs: EducationFaqItem[];
  glossary_terms: EducationGlossaryItem[];
  sources: EducationSourceItem[];
}

// ============================================
// ML Model Types
// ============================================

/**
 * Model type enumeration matching backend ModelType.
 */
export type ModelType = 'classification' | 'detection' | 'segmentation';

/**
 * Model format enumeration matching backend ModelFormat.
 */
export type ModelFormat =
  | 'onnx'
  | 'tflite'
  | 'pytorch'
  | 'tensorflow'
  | 'coreml'
  | 'torchscript';

/**
 * Input shape configuration for ML models.
 */
export interface InputShape {
  width: number;
  height: number;
  channels: number;
}

/**
 * Preprocessing configuration for ML models.
 */
export interface PreprocessingConfig {
  normalize?: boolean;
  mean?: number[];
  std?: number[];
  resize_mode?: 'bilinear' | 'nearest' | 'bicubic';
}

/**
 * Test results summary for ML models.
 */
export interface TestResults {
  samples_tested: number;
  correct: number;
  accuracy: number;
}

/**
 * ML Model type matching backend MLModelResponse schema.
 */
export interface MLModel {
  id: string;
  name: string;
  description: string | null;
  version: string;
  model_type: ModelType;
  model_format: ModelFormat;
  file_path: string;
  file_size: number;
  file_hash: string;
  input_shape: InputShape;
  labels: string[];
  preprocessing: PreprocessingConfig | null;
  is_active: boolean;
  offline_enabled: boolean;
  accuracy: number | null;
  precision_score: number | null;
  recall: number | null;
  f1_score: number | null;
  training_date: string | null;
  test_results: TestResults | null;
  last_tested_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Response from GET /api/v1/ml-models endpoint.
 */
export interface MLModelsListResponse {
  models: MLModel[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Prediction item from model inference.
 */
export interface PredictionItem {
  label: string;
  confidence: number;
}

/**
 * ML Model test result type.
 */
export interface MLModelTest {
  id: string;
  model_id: string;
  test_image_path: string;
  expected_label: string | null;
  predicted_label: string;
  confidence: number;
  all_predictions: PredictionItem[];
  inference_time_ms: number | null;
  tested_by: string | null;
  created_at: string;
}

/**
 * Response from GET /api/v1/ml-models/{id}/tests endpoint.
 */
export interface MLModelTestsListResponse {
  tests: MLModelTest[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Active model status response.
 */
export interface ActiveModelResponse {
  has_active_model: boolean;
  model: MLModel | null;
  simulation_mode: boolean;
}

/**
 * Model download info response.
 */
export interface ModelDownloadInfo {
  id: string;
  name: string;
  version: string;
  model_format: ModelFormat;
  file_size: number;
  file_hash: string;
  download_url: string;
  input_shape: InputShape;
  labels: string[];
  preprocessing: PreprocessingConfig | null;
}

/**
 * Request to create a new ML model.
 */
export interface CreateMLModelRequest {
  name: string;
  description?: string;
  version: string;
  model_type: ModelType;
  model_format: ModelFormat;
  input_width: number;
  input_height: number;
  input_channels?: number;
  labels: string;
  offline_enabled?: boolean;
  accuracy?: number;
  precision_score?: number;
  recall?: number;
  f1_score?: number;
}

/**
 * Request to update an ML model.
 */
export interface UpdateMLModelRequest {
  name?: string;
  description?: string;
  version?: string;
  labels?: string[];
  preprocessing?: PreprocessingConfig;
  offline_enabled?: boolean;
  accuracy?: number;
  precision_score?: number;
  recall?: number;
  f1_score?: number;
}
