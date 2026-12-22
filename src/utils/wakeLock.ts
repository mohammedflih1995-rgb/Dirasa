// Screen Wake Lock API Manager
// Keeps the phone/tablet screen awake during study sessions and Pomodoro focus

class ScreenWakeLockManager {
  private sentinel: any = null;
  private isRequested = false;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'wakeLock' in navigator;
  }

  public async requestLock(): Promise<boolean> {
    if (!this.isSupported()) return false;
    this.isRequested = true;

    try {
      this.sentinel = await (navigator as any).wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        // If release was unexpected and user still wants wake lock, re-request on visibility visible
        this.sentinel = null;
      });
      return true;
    } catch (err) {
      console.warn('Wake Lock request failed:', err);
      return false;
    }
  }

  public async releaseLock(): Promise<boolean> {
    this.isRequested = false;
    if (this.sentinel) {
      try {
        await this.sentinel.release();
        this.sentinel = null;
        return true;
      } catch (err) {
        console.warn('Wake Lock release error:', err);
      }
    }
    return false;
  }

  public isActive(): boolean {
    return !!this.sentinel && !this.sentinel.released;
  }

  public handleVisibilityReacquire() {
    if (this.isRequested && !this.isActive()) {
      this.requestLock().catch(() => {});
    }
  }
}

export const screenWakeLock = new ScreenWakeLockManager();
