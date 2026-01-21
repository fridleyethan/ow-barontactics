import { WINDOWS } from '../utils/constants';

type WindowName = typeof WINDOWS[keyof typeof WINDOWS];

export class WindowService {
  private static instance: WindowService;

  private constructor() {}

  public static getInstance(): WindowService {
    if (!WindowService.instance) {
      WindowService.instance = new WindowService();
    }
    return WindowService.instance;
  }

  /**
   * Get the current window name
   */
  public async getCurrentWindow(): Promise<overwolf.windows.WindowInfo> {
    return new Promise((resolve, reject) => {
      overwolf.windows.getCurrentWindow((result) => {
        if (result.success) {
          resolve(result.window);
        } else {
          reject(new Error('Failed to get current window'));
        }
      });
    });
  }

  /**
   * Obtain a window object by name
   */
  public async obtainWindow(windowName: WindowName): Promise<overwolf.windows.WindowInfo> {
    return new Promise((resolve, reject) => {
      overwolf.windows.obtainDeclaredWindow(windowName, (result) => {
        if (result.success) {
          resolve(result.window);
        } else {
          reject(new Error(`Failed to obtain window: ${windowName}`));
        }
      });
    });
  }

  /**
   * Restore (show) a window
   */
  public async restore(windowName: WindowName): Promise<void> {
    const window = await this.obtainWindow(windowName);
    return new Promise((resolve, reject) => {
      overwolf.windows.restore(window.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error(`Failed to restore window: ${windowName}`));
        }
      });
    });
  }

  /**
   * Minimize a window
   */
  public async minimize(windowName: WindowName): Promise<void> {
    const window = await this.obtainWindow(windowName);
    return new Promise((resolve, reject) => {
      overwolf.windows.minimize(window.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error(`Failed to minimize window: ${windowName}`));
        }
      });
    });
  }

  /**
   * Maximize a window
   */
  public async maximize(windowName: WindowName): Promise<void> {
    const window = await this.obtainWindow(windowName);
    return new Promise((resolve, reject) => {
      overwolf.windows.maximize(window.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error(`Failed to maximize window: ${windowName}`));
        }
      });
    });
  }

  /**
   * Close a window
   */
  public async close(windowName: WindowName): Promise<void> {
    const window = await this.obtainWindow(windowName);
    return new Promise((resolve, reject) => {
      overwolf.windows.close(window.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error(`Failed to close window: ${windowName}`));
        }
      });
    });
  }

  /**
   * Toggle window visibility
   */
  public async toggle(windowName: WindowName): Promise<void> {
    const window = await this.obtainWindow(windowName);
    if (window.isVisible) {
      await this.minimize(windowName);
    } else {
      await this.restore(windowName);
    }
  }

  /**
   * Close the current window
   */
  public async closeCurrentWindow(): Promise<void> {
    const currentWindow = await this.getCurrentWindow();
    return new Promise((resolve, reject) => {
      overwolf.windows.close(currentWindow.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error('Failed to close current window'));
        }
      });
    });
  }

  /**
   * Minimize the current window
   */
  public async minimizeCurrentWindow(): Promise<void> {
    const currentWindow = await this.getCurrentWindow();
    return new Promise((resolve, reject) => {
      overwolf.windows.minimize(currentWindow.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error('Failed to minimize current window'));
        }
      });
    });
  }

  /**
   * Maximize the current window
   */
  public async maximizeCurrentWindow(): Promise<void> {
    const currentWindow = await this.getCurrentWindow();
    return new Promise((resolve, reject) => {
      overwolf.windows.maximize(currentWindow.id, (result) => {
        if (result.success) {
          resolve();
        } else {
          reject(new Error('Failed to maximize current window'));
        }
      });
    });
  }
}
