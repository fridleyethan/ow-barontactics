// Recording metadata stored in localStorage
export interface RecordingMetadata {
  id: string;
  filePath: string;
  thumbnailPath?: string;
  timestamp: number;
  duration: number;
  placement?: number;
  gameMode?: string;
  isFavorite: boolean;
}

// Application settings
export interface AppSettings {
  resolution: number;
  fps: number;
  bitrate: number;
  storageQuotaGb: number;
}

// Recording state
export interface RecordingState {
  isRecording: boolean;
  startTime?: number;
  streamId?: number;
}

// Game state
export interface GameState {
  isRunning: boolean;
  isInMatch: boolean;
  gameMode?: string;
}

// Event types for inter-window communication
export type AppEvent =
  | { type: 'RECORDING_STARTED'; data: { startTime: number } }
  | { type: 'RECORDING_STOPPED'; data: RecordingMetadata }
  | { type: 'GAME_STARTED' }
  | { type: 'GAME_ENDED' }
  | { type: 'MATCH_STARTED' }
  | { type: 'MATCH_ENDED'; data: { placement?: number } }
  | { type: 'SETTINGS_CHANGED'; data: AppSettings };

// Callback type for event listeners
export type EventCallback = (event: AppEvent) => void;
