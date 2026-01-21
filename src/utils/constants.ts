// TFT Game IDs
export const TFT_GAME_ID = 5426;
export const TFT_CLASS_ID = 5426;

// Features to register for TFT game events
export const TFT_FEATURES = [
  'live_client_data',
  'match_info',
  'game_info',
  'me',
  'roster'
] as const;

// Window names matching manifest.json
export const WINDOWS = {
  BACKGROUND: 'background',
  DESKTOP: 'desktop',
  INGAME: 'ingame'
} as const;

// Hotkey names matching manifest.json
export const HOTKEYS = {
  TOGGLE_OVERLAY: 'toggle_overlay'
} as const;

// Storage keys for localStorage
export const STORAGE_KEYS = {
  RECORDINGS: 'barontactics_recordings',
  SETTINGS: 'barontactics_settings'
} as const;

// Default recording settings
export const DEFAULT_SETTINGS = {
  resolution: 1080,
  fps: 30,
  bitrate: 8000,
  storageQuotaGb: 50
} as const;
