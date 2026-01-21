import { RecordingMetadata, RecordingState, AppSettings, EventCallback, AppEvent } from '../models/types';
import { DEFAULT_SETTINGS } from '../utils/constants';
import { StorageService } from './StorageService';

export class RecordingService {
  private static instance: RecordingService;
  private state: RecordingState = { isRecording: false };
  private settings: AppSettings;
  private listeners: EventCallback[] = [];
  private storageService: StorageService;
  private recordingStartTime?: number;

  private constructor() {
    this.storageService = StorageService.getInstance();
    this.settings = this.storageService.getSettings();
  }

  public static getInstance(): RecordingService {
    if (!RecordingService.instance) {
      RecordingService.instance = new RecordingService();
    }
    return RecordingService.instance;
  }

  /**
   * Get current recording state
   */
  public getState(): RecordingState {
    return { ...this.state };
  }

  /**
   * Check if currently recording
   */
  public isRecording(): boolean {
    return this.state.isRecording;
  }

  /**
   * Get recording start time
   */
  public getRecordingStartTime(): number | undefined {
    return this.recordingStartTime;
  }

  /**
   * Subscribe to recording events
   */
  public subscribe(callback: EventCallback): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  /**
   * Start recording
   */
  public async startRecording(): Promise<boolean> {
    if (this.state.isRecording) {
      console.log('[RecordingService] Already recording');
      return false;
    }

    console.log('[RecordingService] Starting recording...');
    const streamSettings = this.getStreamSettings();

    return new Promise((resolve) => {
      overwolf.streaming.start(streamSettings, (result) => {
        if (result.success && result.stream_id) {
          this.state = {
            isRecording: true,
            streamId: result.stream_id,
            startTime: Date.now()
          };
          this.recordingStartTime = Date.now();
          console.log('[RecordingService] Recording started, stream ID:', result.stream_id);
          this.emit({ type: 'RECORDING_STARTED', data: { startTime: this.recordingStartTime } });
          resolve(true);
        } else {
          console.error('[RecordingService] Failed to start recording:', result.error);
          resolve(false);
        }
      });
    });
  }

  /**
   * Stop recording
   */
  public async stopRecording(placement?: number): Promise<RecordingMetadata | null> {
    if (!this.state.isRecording || !this.state.streamId) {
      console.log('[RecordingService] Not recording');
      return null;
    }

    console.log('[RecordingService] Stopping recording...');
    const streamId = this.state.streamId;

    return new Promise((resolve) => {
      overwolf.streaming.stop(streamId, (result) => {
        if (result.success) {
          const duration = this.state.startTime
            ? Math.floor((Date.now() - this.state.startTime) / 1000)
            : 0;

          // Type assertion needed as the result type varies
          const stopResult = result as { success: boolean; path?: string; error?: string };

          const metadata: RecordingMetadata = {
            id: this.generateId(),
            filePath: stopResult.path || '',
            timestamp: this.state.startTime || Date.now(),
            duration,
            placement,
            isFavorite: false
          };

          // Save to storage
          this.storageService.saveRecording(metadata);

          // Reset state
          this.state = { isRecording: false };
          this.recordingStartTime = undefined;

          console.log('[RecordingService] Recording stopped:', metadata);
          this.emit({ type: 'RECORDING_STOPPED', data: metadata });
          resolve(metadata);
        } else {
          console.error('[RecordingService] Failed to stop recording:', result.error);
          this.state = { isRecording: false };
          this.recordingStartTime = undefined;
          resolve(null);
        }
      });
    });
  }

  /**
   * Update settings
   */
  public updateSettings(newSettings: Partial<AppSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    this.storageService.saveSettings(this.settings);
    this.emit({ type: 'SETTINGS_CHANGED', data: this.settings });
  }

  /**
   * Get current settings
   */
  public getSettings(): AppSettings {
    return { ...this.settings };
  }

  /**
   * Get available video encoders
   */
  public async getEncoders(): Promise<overwolf.streaming.EncoderData[]> {
    return new Promise((resolve) => {
      overwolf.streaming.getStreamEncoders((result) => {
        resolve(result.encoders || []);
      });
    });
  }

  private getStreamSettings(): overwolf.streaming.StreamSettings {
    const { resolution, fps, bitrate } = this.settings;

    // Determine width/height from resolution setting
    let width: number;
    let height: number;
    if (resolution === 720) {
      width = 1280;
      height = 720;
    } else if (resolution === 1080) {
      width = 1920;
      height = 1080;
    } else {
      // Native - will be auto-calculated
      width = 1920;
      height = 1080;
    }

    return {
      provider: overwolf.streaming.enums.StreamingProvider.VideoRecorder,
      settings: {
        video: {
          auto_calc_kbps: bitrate === 0,
          fps,
          width,
          height,
          max_kbps: bitrate || 8000,
          buffer_length: 20000,
          sub_folder_name: 'BaronTactics',
          capture_desktop: {
            enable: false,
            monitor_id: 0,
            force_capture: false
          }
        },
        audio: {
          mic: {
            enable: false,
            volume: 100,
            device_id: ''
          },
          game: {
            enable: true,
            volume: 100,
            device_id: ''
          } as overwolf.streaming.GameAudioDevice
        },
        peripherals: {
          capture_mouse_cursor: overwolf.streaming.enums.StreamMouseCursor.both
        },
        quota: {
          max_quota_gb: this.settings.storageQuotaGb || DEFAULT_SETTINGS.storageQuotaGb,
          excluded_directories: ['favorites']
        }
      }
    };
  }

  private emit(event: AppEvent): void {
    this.listeners.forEach((callback) => {
      try {
        callback(event);
      } catch (error) {
        console.error('[RecordingService] Error in event callback:', error);
      }
    });
  }

  private generateId(): string {
    return `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
