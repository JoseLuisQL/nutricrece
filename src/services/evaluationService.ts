/**
 * Evaluation service for creating and managing evaluations.
 */
import { Platform } from 'react-native';
import type { Diagnosis, RiskLevel } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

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
 * Error response from the API.
 */
export interface ApiError {
  detail: string;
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
 * @param token - JWT access token
 * @param childId - UUID of the child
 * @param imageUri - Local URI of the image to upload
 * @returns Evaluation result or error
 */
export async function createEvaluation(
  token: string,
  childId: string,
  imageUri: string
): Promise<CreateEvaluationResult> {
  try {
    const formData = new FormData();
    formData.append('child_id', childId);

    // Handle image based on platform
    if (Platform.OS === 'web') {
      // For web, fetch the image and create a blob
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append('image', blob, 'conjunctiva.jpg');
    } else {
      // For mobile, create a file object from URI
      const filename = imageUri.split('/').pop() || 'conjunctiva.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type,
      } as unknown as Blob);
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/evaluations`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type for FormData - browser/RN will set it with boundary
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData: ApiError = await response.json().catch(() => ({ detail: 'Error desconocido' }));
      return {
        success: false,
        error: errorData.detail || `Error ${response.status}`,
      };
    }

    const data: EvaluationResponse = await response.json();
    return { success: true, data };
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
