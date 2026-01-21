import { RecordingMetadata, AppEvent } from '../models/types';

/**
 * Desktop window controller
 * Handles the main UI for viewing and managing recordings
 */
class DesktopController {
  private recordings: RecordingMetadata[] = [];
  private currentTab = 'recordings';

  constructor() {
    this.init();
  }

  private async init(): Promise<void> {
    console.log('[DesktopController] Initializing...');

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setup());
    } else {
      this.setup();
    }
  }

  private setup(): void {
    this.setupWindowControls();
    this.setupTabs();
    this.setupSettings();
    this.setupVideoModal();
    this.loadRecordings();
    this.subscribeToEvents();
    this.updateStorageInfo();
  }

  private setupWindowControls(): void {
    const minimizeBtn = document.getElementById('btn-minimize');
    const maximizeBtn = document.getElementById('btn-maximize');
    const closeBtn = document.getElementById('btn-close');

    minimizeBtn?.addEventListener('click', () => {
      this.getBackgroundController()?.getWindowService().minimizeCurrentWindow();
    });

    maximizeBtn?.addEventListener('click', () => {
      this.getBackgroundController()?.getWindowService().maximizeCurrentWindow();
    });

    closeBtn?.addEventListener('click', () => {
      this.getBackgroundController()?.getWindowService().closeCurrentWindow();
    });
  }

  private setupTabs(): void {
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const tabName = (tab as HTMLElement).dataset.tab;
        if (tabName) {
          this.switchTab(tabName);
        }
      });
    });
  }

  private switchTab(tabName: string): void {
    this.currentTab = tabName;

    // Update tab buttons
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.classList.toggle('active', (tab as HTMLElement).dataset.tab === tabName);
    });

    // Update content visibility
    const recordingsTab = document.getElementById('recordings-tab');
    const settingsTab = document.getElementById('settings-tab');

    if (recordingsTab) {
      recordingsTab.style.display = tabName === 'recordings' ? 'block' : 'none';
    }
    if (settingsTab) {
      settingsTab.classList.toggle('active', tabName === 'settings');
    }
  }

  private setupSettings(): void {
    const controller = this.getBackgroundController();
    if (!controller) return;

    const settings = controller.getSettings();

    // Set initial values
    const resolutionSelect = document.getElementById('setting-resolution') as HTMLSelectElement;
    const fpsSelect = document.getElementById('setting-fps') as HTMLSelectElement;
    const storageSelect = document.getElementById('setting-storage') as HTMLSelectElement;

    if (resolutionSelect) {
      resolutionSelect.value = settings.resolution.toString();
      resolutionSelect.addEventListener('change', () => {
        controller.updateSettings({ resolution: parseInt(resolutionSelect.value, 10) });
      });
    }

    if (fpsSelect) {
      fpsSelect.value = settings.fps.toString();
      fpsSelect.addEventListener('change', () => {
        controller.updateSettings({ fps: parseInt(fpsSelect.value, 10) });
      });
    }

    if (storageSelect) {
      storageSelect.value = settings.storageQuotaGb.toString();
      storageSelect.addEventListener('change', () => {
        controller.updateSettings({ storageQuotaGb: parseInt(storageSelect.value, 10) });
      });
    }

    // Open folder button
    const openFolderBtn = document.getElementById('btn-open-folder');
    openFolderBtn?.addEventListener('click', () => {
      this.openRecordingsFolder();
    });
  }

  private setupVideoModal(): void {
    const modal = document.getElementById('video-modal');
    const closeBtn = document.getElementById('btn-close-modal');
    const video = document.getElementById('video-player') as HTMLVideoElement;

    closeBtn?.addEventListener('click', () => {
      modal?.classList.remove('active');
      if (video) {
        video.pause();
        video.src = '';
      }
    });

    modal?.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        if (video) {
          video.pause();
          video.src = '';
        }
      }
    });
  }

  private loadRecordings(): void {
    const storageService = this.getBackgroundController()?.getStorageService();
    if (storageService) {
      this.recordings = storageService.getRecordings();
      this.renderRecordings();
    }
  }

  private renderRecordings(): void {
    const grid = document.getElementById('recordings-grid');
    const emptyState = document.getElementById('empty-state');

    if (!grid) return;

    if (this.recordings.length === 0) {
      grid.innerHTML = '';
      emptyState?.classList.remove('hidden');
      emptyState!.style.display = 'flex';
      return;
    }

    emptyState?.classList.add('hidden');
    emptyState!.style.display = 'none';

    grid.innerHTML = this.recordings
      .map((recording) => this.createRecordingCard(recording))
      .join('');

    // Add event listeners to cards
    grid.querySelectorAll('.recording-card').forEach((card) => {
      const id = (card as HTMLElement).dataset.id;
      if (!id) return;

      card.addEventListener('click', () => this.playRecording(id));

      const deleteBtn = card.querySelector('.btn-delete');
      deleteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteRecording(id);
      });

      const favoriteBtn = card.querySelector('.btn-favorite');
      favoriteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFavorite(id);
      });
    });
  }

  private createRecordingCard(recording: RecordingMetadata): string {
    const duration = this.formatDuration(recording.duration);
    const date = this.formatDate(recording.timestamp);
    const placement = recording.placement ? `#${recording.placement}` : '';
    const placementClass = recording.placement === 1 ? 'top1' : recording.placement && recording.placement <= 4 ? 'top4' : '';

    return `
      <div class="recording-card" data-id="${recording.id}">
        <div class="recording-thumbnail">
          <div style="display: flex; align-items: center; justify-content: center; height: 100%; background: var(--bg-tertiary);">
            <span style="font-size: 48px; opacity: 0.5;">&#9658;</span>
          </div>
          <span class="recording-duration">${duration}</span>
        </div>
        <div class="recording-info">
          <div class="recording-title">TFT Match</div>
          <div class="recording-meta">
            <span>${date}</span>
            ${placement ? `<span class="recording-placement ${placementClass}">${placement}</span>` : ''}
          </div>
          <div class="recording-actions" style="margin-top: 8px; display: flex; gap: 8px;">
            <button class="btn btn-secondary btn-favorite" style="padding: 4px 8px; font-size: 12px;">
              ${recording.isFavorite ? '★' : '☆'}
            </button>
            <button class="btn btn-secondary btn-delete" style="padding: 4px 8px; font-size: 12px;">Delete</button>
          </div>
        </div>
      </div>
    `;
  }

  private playRecording(id: string): void {
    const recording = this.recordings.find((r) => r.id === id);
    if (!recording) return;

    const modal = document.getElementById('video-modal');
    const video = document.getElementById('video-player') as HTMLVideoElement;

    if (modal && video) {
      video.src = recording.filePath;
      modal.classList.add('active');
      video.play();
    }
  }

  private async deleteRecording(id: string): Promise<void> {
    const storageService = this.getBackgroundController()?.getStorageService();
    if (!storageService) return;

    const recording = storageService.deleteRecording(id);
    if (recording) {
      // Delete the video file
      await storageService.deleteVideoFile(recording.filePath);
      this.loadRecordings();
      this.updateStorageInfo();
    }
  }

  private toggleFavorite(id: string): void {
    const storageService = this.getBackgroundController()?.getStorageService();
    if (!storageService) return;

    storageService.toggleFavorite(id);
    this.loadRecordings();
  }

  private subscribeToEvents(): void {
    const controller = this.getBackgroundController();
    if (!controller) return;

    controller.subscribe((event: AppEvent) => {
      switch (event.type) {
        case 'RECORDING_STOPPED':
          this.loadRecordings();
          this.updateStorageInfo();
          break;
        case 'RECORDING_STARTED':
          this.updateStatus(true);
          break;
      }
    });

    // Update initial status
    this.updateStatus(controller.isRecording());
  }

  private updateStatus(isRecording: boolean): void {
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');

    if (statusDot) {
      statusDot.classList.toggle('recording', isRecording);
      statusDot.classList.toggle('ready', !isRecording);
    }

    if (statusText) {
      statusText.textContent = isRecording ? 'Recording in progress...' : 'Ready';
    }
  }

  private async updateStorageInfo(): Promise<void> {
    const storageService = this.getBackgroundController()?.getStorageService();
    if (!storageService) return;

    const totalBytes = await storageService.getTotalStorageUsed();
    const totalGB = (totalBytes / (1024 * 1024 * 1024)).toFixed(2);

    const storageInfo = document.getElementById('storage-info');
    const storageUsed = document.getElementById('storage-used');

    if (storageInfo) {
      storageInfo.textContent = `Storage: ${totalGB} GB`;
    }
    if (storageUsed) {
      storageUsed.textContent = `${totalGB} GB used`;
    }
  }

  private openRecordingsFolder(): void {
    // Open the videos folder - this is typically in Overwolf's capture folder
    const videosPath = `${overwolf.io.paths.videos}\\Overwolf\\BaronTactics`;
    console.log('[DesktopController] Opening folder:', videosPath);

    overwolf.utils.openWindowsExplorer(videosPath, (result: { success: boolean; error?: string }) => {
      if (!result.success) {
        console.error('[DesktopController] Failed to open folder:', result.error);
        // Try opening the parent Overwolf folder as fallback
        overwolf.utils.openWindowsExplorer(
          `${overwolf.io.paths.videos}\\Overwolf`,
          () => {}
        );
      }
    });
  }

  private formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  private formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString();
  }

  private getBackgroundController() {
    return overwolf.windows.getMainWindow()?.backgroundController;
  }
}

// Initialize
new DesktopController();
