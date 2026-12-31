/**
 * Coalesces rapid per-document Firestore writes (checkbox toggles, water taps,
 * milestone updates, budget edits) into a single write after `delayMs` of idle time.
 * Also supports immediate flushing on tab hide / unload.
 */
export class DebouncedWriteQueue {
  private timers = new Map<string, number>();
  private runners = new Map<string, () => Promise<void>>();
  private readonly delayMs: number;

  constructor(delayMs = 1500) {
    this.delayMs = delayMs;
  }

  schedule(key: string, runner: () => Promise<void>) {
    const existing = this.timers.get(key);
    if (existing !== undefined) {
      window.clearTimeout(existing);
    }
    this.runners.set(key, runner);
    const id = window.setTimeout(() => {
      this.timers.delete(key);
      const fn = this.runners.get(key);
      this.runners.delete(key);
      if (fn) {
        fn().catch((err) => console.error('Deferred write error:', err));
      }
    }, this.delayMs);
    this.timers.set(key, id);
  }

  cancel(key: string) {
    const existing = this.timers.get(key);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      this.timers.delete(key);
    }
    this.runners.delete(key);
  }

  flushAll() {
    this.timers.forEach((timerId) => window.clearTimeout(timerId));
    this.timers.clear();
    const pending = Array.from(this.runners.values());
    this.runners.clear();
    pending.forEach((fn) => {
      fn().catch((err) => console.error('Flush write error:', err));
    });
  }

  clearAll() {
    this.timers.forEach((timerId) => window.clearTimeout(timerId));
    this.timers.clear();
    this.runners.clear();
  }
}
