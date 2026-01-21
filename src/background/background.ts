import { WindowService } from '../services/WindowService';
import { GameEventsService } from '../services/GameEventsService';
import { RecordingService } from '../services/RecordingService';
import { StorageService } from '../services/StorageService';
import { WINDOWS, TFT_CLASS_ID, HOTKEYS } from '../utils/constants';
import { EventCallback, AppEvent, RecordingState, AppSettings } from '../models/types';

/**
 * BackgroundController - Main orchestrator for the BaronTactics application
 *
 * Responsibilities:
 * - Detect TFT game launch/exit
 * - Manage window visibility based on game state
 * - Start/stop recording based on match events
 * - Expose services for other windows via getMainWindow()
 */
class BackgroundController {
  private static instance: BackgroundController;

  private windowService: WindowService;
  private gameEventsService: GameEventsService;
  private recordingService: RecordingService;
  private storageService: StorageService;

  private isGameRunning = false;
  private eventListeners: EventCallback[] = [];

  private constructor() {
    this.windowService = WindowService.getInstance();
    this.gameEventsService = GameEventsService.getInstance();
    this.recordingService = RecordingService.getInstance();
    this.storageService = StorageService.getInstance();
  }

  public static getInstance(): BackgroundController {
    if (!BackgroundController.instance) {
      BackgroundController.instance = new BackgroundController();
    }
    return BackgroundController.instance;
  }

  /**
   * Initialize and run the background controller
   */
  public async run(): Promise<void> {
    console.log('[BackgroundController] Starting BaronTactics...');

    // Set up game event listeners
    this.setupGameListeners();

    // Set up hotkey listeners
    this.setupHotkeyListeners();

    // Subscribe to game events for recording triggers
    this.gameEventsService.subscribe(this.handleGameEvent);

    // Subscribe to recording events to forward to other windows
    this.recordingService.subscribe(this.handleRecordingEvent);

    // Check if TFT is already running
    const isTFTRunning = await GameEventsService.isTFTRunning();

    if (isTFTRunning) {
      console.log('[BackgroundController] TFT is already running');
      await this.onGameStarted();
    } else {
      console.log('[BackgroundController] TFT is not running, showing desktop window');
      await this.windowService.restore(WINDOWS.DESKTOP);
    }
  }

  /**
   * Subscribe to app events (for use by other windows)
   */
  public subscribe(callback: EventCallback): () => void {
    this.eventListeners.push(callback);
    return () => {
      this.eventListeners = this.eventListeners.filter((l) => l !== callback);
    };
  }

  /**
   * Get current recording state
   */
  public getRecordingState(): RecordingState {
    return this.recordingService.getState();
  }

  /**
   * Get recording start time
   */
  public getRecordingStartTime(): number | undefined {
    return this.recordingService.getRecordingStartTime();
  }

  /**
   * Check if recording
   */
  public isRecording(): boolean {
    return this.recordingService.isRecording();
  }

  /**
   * Get settings
   */
  public getSettings(): AppSettings {
    return this.recordingService.getSettings();
  }

  /**
   * Update settings
   */
  public updateSettings(settings: Partial<AppSettings>): void {
    this.recordingService.updateSettings(settings);
  }

  /**
   * Get storage service for recordings data
   */
  public getStorageService(): StorageService {
    return this.storageService;
  }

  /**
   * Get window service
   */
  public getWindowService(): WindowService {
    return this.windowService;
  }

  private setupGameListeners(): void {
    // Listen for game launch
    overwolf.games.onGameInfoUpdated.addListener((event) => {
      if (!event.gameInfo) return;

      if (event.runningChanged) {
        if (event.gameInfo.isRunning && event.gameInfo.classId === TFT_CLASS_ID) {
          this.onGameStarted();
        } else if (!event.gameInfo.isRunning && this.isGameRunning) {
          this.onGameEnded();
        }
      }
    });
  }

  private setupHotkeyListeners(): void {
    overwolf.settings.hotkeys.onPressed.addListener((event) => {
      if (event.name === HOTKEYS.TOGGLE_OVERLAY) {
        console.log('[BackgroundController] Hotkey pressed: toggle overlay');
        this.windowService.toggle(WINDOWS.INGAME);
      }
    });
  }

  private async onGameStarted(): Promise<void> {
    console.log('[BackgroundController] Game started');
    this.isGameRunning = true;

    // Close desktop window
    try {
      await this.windowService.close(WINDOWS.DESKTOP);
    } catch (e) {
      // Window may not be open
    }

    // Show in-game overlay
    await this.windowService.restore(WINDOWS.INGAME);

    // Register for game events
    const success = await this.gameEventsService.setRequiredFeatures();
    if (success) {
      this.gameEventsService.registerListeners();
    } else {
      console.error('[BackgroundController] Failed to register game events');
    }

    this.emit({ type: 'GAME_STARTED' });
  }

  private async onGameEnded(): Promise<void> {
    console.log('[BackgroundController] Game ended');
    this.isGameRunning = false;

    // Stop recording if active
    if (this.recordingService.isRecording()) {
      const placement = this.gameEventsService.getLastPlacement();
      await this.recordingService.stopRecording(placement);
    }

    // Unregister game event listeners
    this.gameEventsService.unregisterListeners();

    // Close in-game overlay
    try {
      await this.windowService.close(WINDOWS.INGAME);
    } catch (e) {
      // Window may not be open
    }

    // Show desktop window
    await this.windowService.restore(WINDOWS.DESKTOP);

    this.emit({ type: 'GAME_ENDED' });
  }

  private handleGameEvent = async (event: AppEvent): Promise<void> => {
    console.log('[BackgroundController] Game event:', event.type);

    switch (event.type) {
      case 'MATCH_STARTED':
        // Start recording when match begins
        await this.recordingService.startRecording();
        break;

      case 'MATCH_ENDED':
        // Stop recording when match ends
        if (this.recordingService.isRecording()) {
          await this.recordingService.stopRecording(event.data.placement);
        }
        break;
    }

    // Forward to subscribers
    this.emit(event);
  };

  private handleRecordingEvent = (event: AppEvent): void => {
    // Forward recording events to subscribers
    this.emit(event);
  };

  private emit(event: AppEvent): void {
    this.eventListeners.forEach((callback) => {
      try {
        callback(event);
      } catch (error) {
        console.error('[BackgroundController] Error in event callback:', error);
      }
    });
  }
}

// Expose the controller and services on the window for inter-window communication
declare global {
  interface Window {
    backgroundController: BackgroundController;
  }
}

// Initialize and run
const controller = BackgroundController.getInstance();
window.backgroundController = controller;
controller.run();
