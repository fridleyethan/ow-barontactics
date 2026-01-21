import { RecordingMetadata, AppSettings } from '../models/types';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../utils/constants';

export class StorageService {
  private static instance: StorageService;

  private constructor() {}

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  /**
   * Get all recordings
   */
  public getRecordings(): RecordingMetadata[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RECORDINGS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('[StorageService] Failed to get recordings:', error);
      return [];
    }
  }

  /**
   * Save a new recording
   */
  public saveRecording(recording: RecordingMetadata): void {
    try {
      const recordings = this.getRecordings();
      recordings.unshift(recording);
      localStorage.setItem(STORAGE_KEYS.RECORDINGS, JSON.stringify(recordings));
      console.log('[StorageService] Recording saved:', recording.id);
    } catch (error) {
      console.error('[StorageService] Failed to save recording:', error);
    }
  }

  /**
   * Update a recording
   */
  public updateRecording(id: string, updates: Partial<RecordingMetadata>): void {
    try {
      const recordings = this.getRecordings();
      const index = recordings.findIndex((r) => r.id === id);
      if (index !== -1) {
        recordings[index] = { ...recordings[index], ...updates };
        localStorage.setItem(STORAGE_KEYS.RECORDINGS, JSON.stringify(recordings));
      }
    } catch (error) {
      console.error('[StorageService] Failed to update recording:', error);
    }
  }

  /**
   * Delete a recording (metadata only - file deletion is separate)
   */
  public deleteRecording(id: string): RecordingMetadata | null {
    try {
      const recordings = this.getRecordings();
      const index = recordings.findIndex((r) => r.id === id);
      if (index !== -1) {
        const [deleted] = recordings.splice(index, 1);
        localStorage.setItem(STORAGE_KEYS.RECORDINGS, JSON.stringify(recordings));
        console.log('[StorageService] Recording deleted:', id);
        return deleted;
      }
      return null;
    } catch (error) {
      console.error('[StorageService] Failed to delete recording:', error);
      return null;
    }
  }

  /**
   * Get a recording by ID
   */
  public getRecording(id: string): RecordingMetadata | null {
    const recordings = this.getRecordings();
    return recordings.find((r) => r.id === id) || null;
  }

  /**
   * Toggle favorite status
   */
  public toggleFavorite(id: string): boolean {
    const recordings = this.getRecordings();
    const recording = recordings.find((r) => r.id === id);
    if (recording) {
      recording.isFavorite = !recording.isFavorite;
      localStorage.setItem(STORAGE_KEYS.RECORDINGS, JSON.stringify(recordings));
      return recording.isFavorite;
    }
    return false;
  }

  /**
   * Get settings
   */
  public getSettings(): AppSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
      }
      return { ...DEFAULT_SETTINGS };
    } catch (error) {
      console.error('[StorageService] Failed to get settings:', error);
      return { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * Save settings
   */
  public saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      console.log('[StorageService] Settings saved');
    } catch (error) {
      console.error('[StorageService] Failed to save settings:', error);
    }
  }

  /**
   * Clear all data
   */
  public clearAll(): void {
    localStorage.removeItem(STORAGE_KEYS.RECORDINGS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    console.log('[StorageService] All data cleared');
  }

  /**
   * Delete video file from disk
   */
  public async deleteVideoFile(filePath: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Use type assertion for io API methods not fully typed
      const io = overwolf.io as typeof overwolf.io & {
        deleteFile: (path: string, callback: (result: { success: boolean; error?: string }) => void) => void;
      };

      if (typeof io.deleteFile === 'function') {
        io.deleteFile(filePath, (result) => {
          if (result.success) {
            console.log('[StorageService] File deleted:', filePath);
            resolve(true);
          } else {
            console.error('[StorageService] Failed to delete file:', result.error);
            resolve(false);
          }
        });
      } else {
        console.warn('[StorageService] deleteFile not available');
        resolve(false);
      }
    });
  }

  /**
   * Get total size of recordings
   */
  public async getTotalStorageUsed(): Promise<number> {
    const recordings = this.getRecordings();
    let totalSize = 0;

    for (const recording of recordings) {
      const size = await this.getFileSize(recording.filePath);
      totalSize += size;
    }

    return totalSize;
  }

  /**
   * Get file size in bytes
   */
  private getFileSize(filePath: string): Promise<number> {
    return new Promise((resolve) => {
      // Use type assertion for io API methods not fully typed
      const io = overwolf.io as typeof overwolf.io & {
        getFileSize: (path: string, callback: (result: { success: boolean; size?: number; error?: string }) => void) => void;
      };

      if (typeof io.getFileSize === 'function') {
        io.getFileSize(filePath, (result) => {
          if (result.success && result.size !== undefined) {
            resolve(result.size);
          } else {
            resolve(0);
          }
        });
      } else {
        resolve(0);
      }
    });
  }
}
