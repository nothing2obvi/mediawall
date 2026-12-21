// Share overlapping polls for a space without caching completed snapshots.
export class DisplayWork<T> {
  private pending = new Map<string, Promise<T>>();
  get active() { return this.pending.size; }
  run(key: string, task: () => Promise<T>): Promise<T> {
    const existing = this.pending.get(key);
    if (existing) return existing;
    const pending = Promise.resolve().then(task);
    this.pending.set(key, pending);
    void pending.then(() => this.clear(key, pending), () => this.clear(key, pending));
    return pending;
  }
  private clear(key: string, pending: Promise<T>) {
    if (this.pending.get(key) === pending) this.pending.delete(key);
  }
}

// A scan pass shares successful warms across spaces, but failures can retry.
export class ScanImages {
  private completed = new Set<string>();
  async warm(url: string, task: () => Promise<boolean>) {
    if (this.completed.has(url)) return true;
    const ok = await task();
    if (ok) this.completed.add(url);
    return ok;
  }
}
