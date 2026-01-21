import { AppEvent } from '../models/types';

/**
 * In-game overlay controller
 * Displays recording status and timer during TFT matches
 */
class IngameController {
  private isRecording = false;
  private recordingStartTime?: number;
  private timerInterval?: number;

  constructor() {
    this.init();
  }

  private async init(): Promise<void> {
    console.log('[IngameController] Initializing...');

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setup());
    } else {
      this.setup();
    }
  }

  private setup(): void {
    this.setupDragging();
    this.subscribeToEvents();
    this.syncState();
  }

  /**
   * Allow the overlay to be dragged
   */
  private setupDragging(): void {
    const overlay = document.getElementById('overlay');
    if (!overlay) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;

    overlay.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      overlay.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      overwolf.windows.getCurrentWindow((result) => {
        if (result.success) {
          overwolf.windows.changePosition(
            result.window.id,
            result.window.left + deltaX,
            result.window.top + deltaY,
            () => {}
          );
        }
      });
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      overlay.style.cursor = 'move';
    });
  }

  /**
   * Subscribe to events from background controller
   */
  private subscribeToEvents(): void {
    const controller = this.getBackgroundController();
    if (!controller) {
      console.warn('[IngameController] Background controller not available');
      return;
    }

    controller.subscribe((event: AppEvent) => {
      switch (event.type) {
        case 'RECORDING_STARTED':
          this.onRecordingStarted(event.data.startTime);
          break;
        case 'RECORDING_STOPPED':
          this.onRecordingStopped();
          break;
        case 'MATCH_STARTED':
          // Recording will start automatically via RECORDING_STARTED
          break;
        case 'MATCH_ENDED':
          // Recording will stop automatically via RECORDING_STOPPED
          break;
      }
    });
  }

  /**
   * Sync current state with background controller
   */
  private syncState(): void {
    const controller = this.getBackgroundController();
    if (!controller) return;

    const isRecording = controller.isRecording();
    const startTime = controller.getRecordingStartTime();

    if (isRecording && startTime) {
      this.onRecordingStarted(startTime);
    } else {
      this.onRecordingStopped();
    }
  }

  private onRecordingStarted(startTime: number): void {
    console.log('[IngameController] Recording started');
    this.isRecording = true;
    this.recordingStartTime = startTime;

    const recDot = document.getElementById('rec-dot');
    const recText = document.getElementById('rec-text');

    if (recDot) {
      recDot.classList.add('recording');
    }
    if (recText) {
      recText.textContent = 'REC';
    }

    this.startTimer();
  }

  private onRecordingStopped(): void {
    console.log('[IngameController] Recording stopped');
    this.isRecording = false;
    this.recordingStartTime = undefined;

    const recDot = document.getElementById('rec-dot');
    const recText = document.getElementById('rec-text');
    const recTimer = document.getElementById('rec-timer');

    if (recDot) {
      recDot.classList.remove('recording');
    }
    if (recText) {
      recText.textContent = 'READY';
    }
    if (recTimer) {
      recTimer.textContent = '00:00';
    }

    this.stopTimer();
  }

  private startTimer(): void {
    this.stopTimer();

    this.timerInterval = window.setInterval(() => {
      this.updateTimer();
    }, 1000);

    // Initial update
    this.updateTimer();
  }

  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  private updateTimer(): void {
    if (!this.recordingStartTime) return;

    const elapsed = Math.floor((Date.now() - this.recordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;

    const recTimer = document.getElementById('rec-timer');
    if (recTimer) {
      recTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  private getBackgroundController() {
    return overwolf.windows.getMainWindow()?.backgroundController;
  }
}

// Initialize
new IngameController();
