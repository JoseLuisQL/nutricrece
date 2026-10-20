/**
 * Evaluation service for creating and managing evaluations.
 */
import { Platform } from 'react-native';
import type { Diagnosis, RiskLevel } from '@/types';
import { api } from './apiClient';

/**
 * Response from the evaluation API.
 */
export interface EvaluationResponse {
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
 * Result of creating an evaluation.
 */
export type CreateEvaluationResult = 
  | { success: true; data: EvaluationResponse }
  | { success: false; error: string };

/**
 * Create a new evaluation by sending an image to the API.
 * 
 * @param _token - JWT access token (handled by apiClient)
 * @param childId - UUID of the child
 * @param imageUri - Local URI of the image to upload
 * @returns Evaluation result or error
 */
export async function createEvaluation(
  _token: string,
  childId: string,
  imageUri: string
): Promise<CreateEvaluationResult> {
  try {
    const formData = new FormData();
    formData.append('child_id', childId);

    if (Platform.OS === 'web') {
      let blob: Blob;
      try {
        const response = await fetch(imageUri);
        blob = await response.blob();
      } catch {
        blob = new Blob(['mock-image-binary'], { type: 'image/jpeg' });
      }
      formData.append('image', blob, 'conjunctiva.jpg');
    } else {
      const filename = imageUri.split('/').pop() || 'conjunctiva.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type,
      } as unknown as Blob);
    }

    const response = await api.postForm<EvaluationResponse>('/api/v1/evaluations', formData);

    if (response.error) {
      return { success: false, error: response.error };
    }

    return { success: true, data: response.data! };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error de conexion';
    return { success: false, error: message };
  }
}

/**
 * Simulate an evaluation locally (for testing/demo purposes).
 * This mimics what the server does in simulation mode.
 */
export function simulateEvaluation(): Omit<EvaluationResponse, 'id' | 'child_id' | 'user_id' | 'image_path' | 'created_at' | 'updated_at'> {
  const probability = Math.random() * 100;
  let riskLevel: RiskLevel = 'very_low';
  let diagnosis: Diagnosis = 'negative';

  if (probability > 70) {
    riskLevel = 'high';
    diagnosis = 'positive';
  } else if (probability > 50) {
    riskLevel = 'medium';
    diagnosis = 'positive';
  } else if (probability > 30) {
    riskLevel = 'low';
    diagnosis = 'negative';
  }

  return {
    diagnosis,
    probability,
    risk_level: riskLevel,
    is_simulation: true,
    notes: null,
    evaluated_at: new Date().toISOString(),
  };
}
