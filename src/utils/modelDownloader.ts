/**
 * Model Downloader Utility for offline ML model management
 *
 * Uses expo-file-system to download and cache ML models locally
 * for offline inference on mobile devices.
 */
import { Platform } from 'react-native';
import type { ModelDownloadInfo } from '@/types';
import type { LocalModelInfo } from '@stores/mlModelStore';

// Dynamic import for expo-file-system (only available on native)
let FileSystem: typeof import('expo-file-system') | null = null;

// Initialize FileSystem only on native platforms
async function getFileSystem(): Promise<typeof import('expo-file-system') | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  if (!FileSystem) {
    try {
      FileSystem = await import('expo-file-system');
    } catch {
      console.warn('expo-file-system not available');
      return null;
    }
  }

  return FileSystem;
}

// Directory for storing ML models
const MODELS_DIR_NAME = 'ml-models';

/**
 * Get the models directory path
 */
async function getModelsDirectory(): Promise<string | null> {
  const fs = await getFileSystem();
  if (!fs) return null;

  // Access documentDirectory safely
  const docDir = (fs as { documentDirectory?: string }).documentDirectory;
  if (!docDir) return null;

  return `${docDir}${MODELS_DIR_NAME}/`;
}

/**
 * Ensure the models directory exists
 */
async function ensureModelsDirectory(): Promise<string | null> {
  const fs = await getFileSystem();
  if (!fs) return null;

  const modelsDir = await getModelsDirectory();
  if (!modelsDir) return null;

  const dirInfo = await fs.getInfoAsync(modelsDir);
  if (!dirInfo.exists) {
    await fs.makeDirectoryAsync(modelsDir, { intermediates: true });
  }

  return modelsDir;
}

/**
 * Get the local file path for a model
 */
export async function getModelLocalPath(modelId: string, format: string): Promise<string | null> {
  const modelsDir = await getModelsDirectory();
  if (!modelsDir) return null;

  return `${modelsDir}${modelId}.${format}`;
}

/**
 * Check if a model exists locally
 */
export async function isModelDownloaded(modelId: string, format: string): Promise<boolean> {
  const fs = await getFileSystem();
  if (!fs) return false;

  const localPath = await getModelLocalPath(modelId, format);
  if (!localPath) return false;

  const fileInfo = await fs.getInfoAsync(localPath);
  return fileInfo.exists;
}

/**
 * Download a model file with progress tracking
 */
export async function downloadModel(
  downloadInfo: ModelDownloadInfo,
  authToken: string,
  onProgress?: (progress: number) => void
): Promise<LocalModelInfo | null> {
  const fs = await getFileSystem();
  if (!fs) {
    console.warn('Model download not supported on web');
    return null;
  }

  const modelsDir = await ensureModelsDirectory();
  if (!modelsDir) {
    throw new Error('Could not create models directory');
  }

  const localPath = `${modelsDir}${downloadInfo.id}.${downloadInfo.model_format}`;

  // Create download with progress tracking
  const downloadResumable = fs.createDownloadResumable(
    downloadInfo.download_url,
    localPath,
    {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    },
    (downloadProgress) => {
      const progress =
        downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
      onProgress?.(Math.round(progress * 100));
    }
  );

  try {
    const result = await downloadResumable.downloadAsync();

    if (!result || !result.uri) {
      throw new Error('Download failed - no result');
    }

    // Verify file was downloaded
    const fileInfo = await fs.getInfoAsync(result.uri);
    if (!fileInfo.exists) {
      throw new Error('Downloaded file not found');
    }

    // Create local model info
    const localModel: LocalModelInfo = {
      id: downloadInfo.id,
      name: downloadInfo.name,
      version: downloadInfo.version,
      modelFormat: downloadInfo.model_format,
      localPath: result.uri,
      fileHash: downloadInfo.file_hash,
      fileSize: downloadInfo.file_size,
      downloadedAt: new Date().toISOString(),
      inputShape: downloadInfo.input_shape,
      labels: downloadInfo.labels,
      preprocessing: downloadInfo.preprocessing as Record<string, unknown> | null,
    };

    return localModel;
  } catch (error) {
    // Clean up partial download
    try {
      const exists = await fs.getInfoAsync(localPath);
      if (exists.exists) {
        await fs.deleteAsync(localPath);
      }
    } catch {
      // Ignore cleanup errors
    }

    throw error;
  }
}

/**
 * Delete a locally downloaded model
 */
export async function deleteLocalModel(modelId: string, format: string): Promise<boolean> {
  const fs = await getFileSystem();
  if (!fs) return false;

  const localPath = await getModelLocalPath(modelId, format);
  if (!localPath) return false;

  try {
    const fileInfo = await fs.getInfoAsync(localPath);
    if (fileInfo.exists) {
      await fs.deleteAsync(localPath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Get info about a locally stored model
 */
export async function getLocalModelInfo(localPath: string): Promise<{
  exists: boolean;
  size?: number;
  modificationTime?: number;
}> {
  const fs = await getFileSystem();
  if (!fs) {
    return { exists: false };
  }

  try {
    const fileInfo = await fs.getInfoAsync(localPath);
    if (fileInfo.exists && !fileInfo.isDirectory) {
      return {
        exists: true,
        size: fileInfo.size,
        modificationTime: fileInfo.modificationTime,
      };
    }
    return { exists: false };
  } catch {
    return { exists: false };
  }
}

/**
 * Clear all downloaded models
 */
export async function clearAllModels(): Promise<boolean> {
  const fs = await getFileSystem();
  if (!fs) return false;

  const modelsDir = await getModelsDirectory();
  if (!modelsDir) return false;

  try {
    const dirInfo = await fs.getInfoAsync(modelsDir);
    if (dirInfo.exists) {
      await fs.deleteAsync(modelsDir);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Get the total size of downloaded models
 */
export async function getDownloadedModelsSize(): Promise<number> {
  const fs = await getFileSystem();
  if (!fs) return 0;

  const modelsDir = await getModelsDirectory();
  if (!modelsDir) return 0;

  try {
    const dirInfo = await fs.getInfoAsync(modelsDir);
    if (!dirInfo.exists) return 0;

    const files = await fs.readDirectoryAsync(modelsDir);
    let totalSize = 0;

    for (const file of files) {
      const fileInfo = await fs.getInfoAsync(`${modelsDir}${file}`);
      if (fileInfo.exists && !fileInfo.isDirectory && fileInfo.size) {
        totalSize += fileInfo.size;
      }
    }

    return totalSize;
  } catch {
    return 0;
  }
}

/**
 * Check if offline mode is supported on this platform
 */
export function isOfflineModeSupported(): boolean {
  return Platform.OS !== 'web';
}
