/**
 * An in-process cache in front of one slow, fallible load (the blog from Cosmos DB, the GitHub
 * repositories):
 *
 * - a value is fresh for `ttlMs`; after that the next `get()` loads again, or (`serveStale`)
 *   answers with the old value at once and loads in the background;
 * - one load at a time: concurrent callers share it (no stampede);
 * - a failed load keeps the last good value (and retries after `retryAfterFailureMs`); without a
 *   good value the error reaches the caller, and further calls fail fast until the retry time;
 * - `invalidate()` makes the next `get()` load again and wait for it, whatever the age of the value
 *   (a load already running when invalidate() is called does not count).
 *
 * The load receives the last good value, so it can reuse what did not change.
 */
export interface RefreshingCacheOptions<T> {
  load: (previous: T | undefined) => Promise<T>;
  ttlMs: number;
  retryAfterFailureMs: number;
  /** Answer with an expired (not invalidated) value while a background load replaces it. */
  serveStale?: boolean;
  /** Called on every failed load; `fallback` tells whether a last good value is served instead. */
  onError?: (error: unknown, fallback: boolean) => void;
  now?: () => number;
}

interface Inflight<T> {
  generation: number;
  promise: Promise<T>;
}

export class RefreshingCache<T> {
  private readonly options: RefreshingCacheOptions<T>;
  private generation = 0;
  private hasValue = false;
  private value: T | undefined;
  /** The generation `value` is current for. */
  private valueGeneration = -1;
  private freshUntil = 0;
  private inflight: Inflight<T> | undefined;
  private failure: { generation: number; until: number; error: unknown } | undefined;

  constructor(options: RefreshingCacheOptions<T>) {
    this.options = options;
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  /** The last good value, without loading. */
  peek(): T | undefined {
    return this.value;
  }

  invalidate(): void {
    this.generation += 1;
  }

  get(): Promise<T> {
    const now = this.now();
    const current = this.hasValue && this.valueGeneration === this.generation;
    if (current && now < this.freshUntil) return Promise.resolve(this.value as T);
    if (current && this.options.serveStale) {
      this.refresh().catch(() => {});
      return Promise.resolve(this.value as T);
    }
    if (
      !this.hasValue &&
      !this.inflight &&
      this.failure &&
      this.failure.generation === this.generation &&
      now < this.failure.until
    ) {
      return Promise.reject(this.failure.error);
    }
    return this.refresh();
  }

  private refresh(): Promise<T> {
    if (this.inflight && this.inflight.generation === this.generation) return this.inflight.promise;
    const generation = this.generation;
    const promise = this.run(generation, this.hasValue ? this.value : undefined);
    const inflight = { generation, promise };
    this.inflight = inflight;
    const clear = () => {
      if (this.inflight === inflight) this.inflight = undefined;
    };
    promise.then(clear, clear);
    return promise;
  }

  private async run(generation: number, previous: T | undefined): Promise<T> {
    try {
      const value = await this.options.load(previous);
      if (generation >= this.valueGeneration) {
        this.value = value;
        this.hasValue = true;
        this.valueGeneration = generation;
        this.freshUntil = this.now() + this.options.ttlMs;
        this.failure = undefined;
      }
      return value;
    } catch (error) {
      this.options.onError?.(error, this.hasValue);
      const retryAt = this.now() + this.options.retryAfterFailureMs;
      if (!this.hasValue) {
        this.failure = { generation, until: retryAt, error };
        throw error;
      }
      if (generation >= this.valueGeneration) {
        // Serve the last good value as if it were fresh until the retry time.
        this.valueGeneration = generation;
        this.freshUntil = retryAt;
      }
      return this.value as T;
    }
  }
}
