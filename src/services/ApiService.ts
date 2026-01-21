import { ConfigService } from './ConfigService';
import { RecordingMetadata } from '../models/types';

/**
 * API Service for communicating with the backend server
 * Handles all HTTP requests to the database API
 */
export class ApiService {
  private static instance: ApiService;
  private baseUrl: string;

  private constructor() {
    this.baseUrl = ConfigService.getInstance().getApiUrl();
  }

  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  /**
   * Generic fetch wrapper with error handling
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const defaultHeaders: HeadersInit = {
      'Content-Type': 'application/json'
    };

    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API Error (${response.status}): ${error}`);
    }

    return response.json();
  }

  // ============ Recording Endpoints ============

  /**
   * Get all recordings from the database
   */
  public async getRecordings(): Promise<RecordingMetadata[]> {
    try {
      return await this.request<RecordingMetadata[]>('/api/recordings');
    } catch (error) {
      console.error('[ApiService] Failed to get recordings:', error);
      return [];
    }
  }

  /**
   * Get a single recording by ID
   */
  public async getRecording(id: string): Promise<RecordingMetadata | null> {
    try {
      return await this.request<RecordingMetadata>(`/api/recordings/${id}`);
    } catch (error) {
      console.error('[ApiService] Failed to get recording:', error);
      return null;
    }
  }

  /**
   * Save a new recording to the database
   */
  public async saveRecording(recording: RecordingMetadata): Promise<RecordingMetadata | null> {
    try {
      return await this.request<RecordingMetadata>('/api/recordings', {
        method: 'POST',
        body: JSON.stringify(recording)
      });
    } catch (error) {
      console.error('[ApiService] Failed to save recording:', error);
      return null;
    }
  }

  /**
   * Update an existing recording
   */
  public async updateRecording(
    id: string,
    updates: Partial<RecordingMetadata>
  ): Promise<RecordingMetadata | null> {
    try {
      return await this.request<RecordingMetadata>(`/api/recordings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates)
      });
    } catch (error) {
      console.error('[ApiService] Failed to update recording:', error);
      return null;
    }
  }

  /**
   * Delete a recording from the database
   */
  public async deleteRecording(id: string): Promise<boolean> {
    try {
      await this.request<void>(`/api/recordings/${id}`, {
        method: 'DELETE'
      });
      return true;
    } catch (error) {
      console.error('[ApiService] Failed to delete recording:', error);
      return false;
    }
  }

  /**
   * Toggle favorite status for a recording
   */
  public async toggleFavorite(id: string): Promise<boolean> {
    try {
      const result = await this.request<{ isFavorite: boolean }>(
        `/api/recordings/${id}/favorite`,
        { method: 'POST' }
      );
      return result.isFavorite;
    } catch (error) {
      console.error('[ApiService] Failed to toggle favorite:', error);
      return false;
    }
  }

  // ============ Stats Endpoints ============

  /**
   * Get storage statistics
   */
  public async getStorageStats(): Promise<{ totalSize: number; count: number }> {
    try {
      return await this.request<{ totalSize: number; count: number }>('/api/stats/storage');
    } catch (error) {
      console.error('[ApiService] Failed to get storage stats:', error);
      return { totalSize: 0, count: 0 };
    }
  }

  /**
   * Health check for the API server
   */
  public async healthCheck(): Promise<boolean> {
    try {
      await this.request<{ status: string }>('/api/health');
      return true;
    } catch (error) {
      console.error('[ApiService] Health check failed:', error);
      return false;
    }
  }
}
