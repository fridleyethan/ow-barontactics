import { TFT_FEATURES, TFT_CLASS_ID } from '../utils/constants';
import { EventCallback, AppEvent } from '../models/types';

export class GameEventsService {
  private static instance: GameEventsService;
  private listeners: EventCallback[] = [];
  private isRegistered = false;
  private currentPlacement?: number;

  private constructor() {}

  public static getInstance(): GameEventsService {
    if (!GameEventsService.instance) {
      GameEventsService.instance = new GameEventsService();
    }
    return GameEventsService.instance;
  }

  /**
   * Register event listeners with the Overwolf Game Events API
   */
  public registerListeners(): void {
    if (this.isRegistered) return;

    overwolf.games.events.onInfoUpdates2.addListener(this.onInfoUpdate);
    overwolf.games.events.onNewEvents.addListener(this.onNewEvent);
    this.isRegistered = true;
    console.log('[GameEventsService] Listeners registered');
  }

  /**
   * Unregister event listeners
   */
  public unregisterListeners(): void {
    if (!this.isRegistered) return;

    overwolf.games.events.onInfoUpdates2.removeListener(this.onInfoUpdate);
    overwolf.games.events.onNewEvents.removeListener(this.onNewEvent);
    this.isRegistered = false;
    console.log('[GameEventsService] Listeners unregistered');
  }

  /**
   * Set required features for TFT game events with retry logic
   */
  public async setRequiredFeatures(): Promise<boolean> {
    const MAX_RETRIES = 10;
    const RETRY_DELAY = 3000;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      console.log(`[GameEventsService] Setting required features (attempt ${attempt}/${MAX_RETRIES})`);

      const result = await this.trySetFeatures();
      if (result) {
        console.log('[GameEventsService] Features set successfully');
        return true;
      }

      if (attempt < MAX_RETRIES) {
        await this.delay(RETRY_DELAY);
      }
    }

    console.error('[GameEventsService] Failed to set required features after max retries');
    return false;
  }

  private trySetFeatures(): Promise<boolean> {
    return new Promise((resolve) => {
      overwolf.games.events.setRequiredFeatures(
        TFT_FEATURES as unknown as string[],
        (result) => {
          if (result.success) {
            console.log('[GameEventsService] Features registered:', result.supportedFeatures);
            resolve(true);
          } else {
            console.warn('[GameEventsService] Failed to set features:', result.error);
            resolve(false);
          }
        }
      );
    });
  }

  /**
   * Get the current game info
   */
  public async getInfo(): Promise<overwolf.games.events.GetInfoResult | null> {
    return new Promise((resolve) => {
      overwolf.games.events.getInfo((result) => {
        if (result.success) {
          resolve(result);
        } else {
          resolve(null);
        }
      });
    });
  }

  /**
   * Subscribe to app events
   */
  public subscribe(callback: EventCallback): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  /**
   * Get the last known placement
   */
  public getLastPlacement(): number | undefined {
    return this.currentPlacement;
  }

  private emit(event: AppEvent): void {
    this.listeners.forEach((callback) => {
      try {
        callback(event);
      } catch (error) {
        console.error('[GameEventsService] Error in event callback:', error);
      }
    });
  }

  private onInfoUpdate = (info: overwolf.games.events.InfoUpdates2Event): void => {
    console.log('[GameEventsService] Info update:', info);

    // Check for match state changes
    if (info.feature === 'match_info') {
      // Handle match start/end from info updates if available
    }

    // Check for placement updates - use type assertion for dynamic game data
    if (info.feature === 'me') {
      const infoData = info.info as Record<string, unknown>;
      const meInfo = infoData.me as { placement?: string } | undefined;
      if (meInfo?.placement) {
        this.currentPlacement = parseInt(meInfo.placement, 10);
        console.log('[GameEventsService] Placement updated:', this.currentPlacement);
      }
    }
  };

  private onNewEvent = (event: overwolf.games.events.NewGameEvents): void => {
    console.log('[GameEventsService] New events:', event);

    for (const gameEvent of event.events) {
      switch (gameEvent.name) {
        case 'match_start':
          console.log('[GameEventsService] Match started');
          this.currentPlacement = undefined;
          this.emit({ type: 'MATCH_STARTED' });
          break;

        case 'match_end':
          console.log('[GameEventsService] Match ended, placement:', this.currentPlacement);
          this.emit({ type: 'MATCH_ENDED', data: { placement: this.currentPlacement } });
          break;

        default:
          console.log('[GameEventsService] Unhandled event:', gameEvent.name);
      }
    }
  };

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check if TFT is currently running
   */
  public static async isTFTRunning(): Promise<boolean> {
    return new Promise((resolve) => {
      overwolf.games.getRunningGameInfo((result) => {
        if (result && result.classId === TFT_CLASS_ID) {
          resolve(true);
        } else {
          resolve(false);
        }
      });
    });
  }

  /**
   * Register listener for game launch/exit
   */
  public static onGameLaunched(callback: (info: overwolf.games.RunningGameInfo) => void): void {
    overwolf.games.onGameInfoUpdated.addListener((event) => {
      if (event.gameInfo && event.runningChanged && event.gameInfo.isRunning) {
        if (event.gameInfo.classId === TFT_CLASS_ID) {
          callback(event.gameInfo);
        }
      }
    });
  }

  /**
   * Register listener for game exit
   */
  public static onGameExited(callback: () => void): void {
    overwolf.games.onGameInfoUpdated.addListener((event) => {
      if (event.runningChanged && !event.gameInfo?.isRunning) {
        callback();
      }
    });
  }
}
