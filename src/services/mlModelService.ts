/**
 * ML Models API Service
 */
import { api, API_BASE_URL } from './apiClient';
import type {
  MLModel,
  MLModelsListResponse,
  MLModelTest,
  MLModelTestsListResponse,
  ActiveModelResponse,
  ModelDownloadInfo,
  UpdateMLModelRequest,
  CreateMLModelRequest,
} from '@/types';

const ML_MODELS_BASE = '/api/v1/ml-models';

/**
 * List all ML models (admin only)
 */
export async function listMLModels(
  skip = 0,
  limit = 10,
  includeDeleted = false
): Promise<{ data: MLModelsListResponse | null; error: string | null }> {
  const params = new URLSearchParams({
    skip: skip.toString(),
    limit: limit.toString(),
    include_deleted: includeDeleted.toString(),
  });

  const response = await api.get<MLModelsListResponse>(
    `${ML_MODELS_BASE}?${params.toString()}`
  );

  return { data: response.data, error: response.error };
}

/**
 * Get a specific ML model by ID
 */
export async function getMLModel(
  modelId: string
): Promise<{ data: MLModel | null; error: string | null }> {
  const response = await api.get<MLModel>(`${ML_MODELS_BASE}/${modelId}`);
  return { data: response.data, error: response.error };
}

/**
 * Get the currently active ML model
 */
export async function getActiveModel(): Promise<{
  data: ActiveModelResponse | null;
  error: string | null;
}> {
  const response = await api.get<ActiveModelResponse>(`${ML_MODELS_BASE}/active`);
  return { data: response.data, error: response.error };
}

/**
 * Create a new ML model with file upload
 */
export async function createMLModel(
  data: CreateMLModelRequest,
  modelFile: File,
  _onProgress?: (progress: number) => void
): Promise<{ data: MLModel | null; error: string | null }> {
  const formData = new FormData();

  // Add all form fields
  formData.append('name', data.name);
  formData.append('version', data.version);
  formData.append('model_type', data.model_type);
  formData.append('model_format', data.model_format);
  formData.append('input_width', data.input_width.toString());
  formData.append('input_height', data.input_height.toString());
  formData.append('input_channels', (data.input_channels || 3).toString());
  formData.append('labels', data.labels);
  formData.append('offline_enabled', (data.offline_enabled || false).toString());

  if (data.description) {
    formData.append('description', data.description);
  }
  if (data.accuracy !== undefined) {
    formData.append('accuracy', data.accuracy.toString());
  }
  if (data.precision_score !== undefined) {
    formData.append('precision_score', data.precision_score.toString());
  }
  if (data.recall !== undefined) {
    formData.append('recall', data.recall.toString());
  }
  if (data.f1_score !== undefined) {
    formData.append('f1_score', data.f1_score.toString());
  }

  // Add model file
  formData.append('model_file', modelFile);

  const response = await api.postForm<MLModel>(ML_MODELS_BASE, formData);
  return { data: response.data, error: response.error };
}

/**
 * Update an ML model's metadata
 */
export async function updateMLModel(
  modelId: string,
  data: UpdateMLModelRequest
): Promise<{ data: MLModel | null; error: string | null }> {
  const response = await api.put<MLModel>(`${ML_MODELS_BASE}/${modelId}`, data);
  return { data: response.data, error: response.error };
}

/**
 * Delete an ML model (soft delete)
 */
export async function deleteMLModel(
  modelId: string
): Promise<{ success: boolean; error: string | null }> {
  const response = await api.delete<void>(`${ML_MODELS_BASE}/${modelId}`);
  return { success: response.status === 204, error: response.error };
}

/**
 * Activate an ML model
 */
export async function activateMLModel(
  modelId: string
): Promise<{ data: MLModel | null; error: string | null }> {
  const response = await api.post<MLModel>(`${ML_MODELS_BASE}/${modelId}/activate`);
  return { data: response.data, error: response.error };
}

/**
 * Deactivate an ML model
 */
export async function deactivateMLModel(
  modelId: string
): Promise<{ data: MLModel | null; error: string | null }> {
  const response = await api.post<MLModel>(`${ML_MODELS_BASE}/${modelId}/deactivate`);
  return { data: response.data, error: response.error };
}

/**
 * Test an ML model with an image
 */
export async function testMLModel(
  modelId: string,
  imageFile: File | Blob,
  expectedLabel?: string
): Promise<{ data: MLModelTest | null; error: string | null }> {
  const formData = new FormData();
  formData.append('image', imageFile);

  if (expectedLabel) {
    formData.append('expected_label', expectedLabel);
  }

  const response = await api.postForm<MLModelTest>(
    `${ML_MODELS_BASE}/${modelId}/test`,
    formData
  );
  return { data: response.data, error: response.error };
}

/**
 * Get test results for an ML model
 */
export async function listMLModelTests(
  modelId: string,
  skip = 0,
  limit = 10
): Promise<{ data: MLModelTestsListResponse | null; error: string | null }> {
  const params = new URLSearchParams({
    skip: skip.toString(),
    limit: limit.toString(),
  });

  const response = await api.get<MLModelTestsListResponse>(
    `${ML_MODELS_BASE}/${modelId}/tests?${params.toString()}`
  );
  return { data: response.data, error: response.error };
}

/**
 * Get download info for an ML model
 */
export async function getModelDownloadInfo(
  modelId: string
): Promise<{ data: ModelDownloadInfo | null; error: string | null }> {
  const response = await api.get<ModelDownloadInfo>(
    `${ML_MODELS_BASE}/${modelId}/download-info`
  );
  return { data: response.data, error: response.error };
}

/**
 * Get the download URL for a model
 */
export function getModelDownloadUrl(modelId: string): string {
  return `${API_BASE_URL}${ML_MODELS_BASE}/${modelId}/download`;
}

// Format helpers
export const MODEL_TYPE_LABELS: Record<string, string> = {
  classification: 'Clasificacion',
  detection: 'Deteccion',
  segmentation: 'Segmentacion',
};

export const MODEL_FORMAT_LABELS: Record<string, string> = {
  onnx: 'ONNX',
  tflite: 'TensorFlow Lite',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  coreml: 'CoreML',
  torchscript: 'TorchScript',
};

export const MODEL_FORMAT_EXTENSIONS: Record<string, string[]> = {
  onnx: ['.onnx'],
  tflite: ['.tflite'],
  pytorch: ['.pt', '.pth'],
  tensorflow: ['.pb', '.h5'],
  coreml: ['.mlmodel', '.mlpackage'],
  torchscript: ['.pt'],
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
