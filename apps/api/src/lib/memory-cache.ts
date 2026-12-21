// Process-local cache for shared, read-only data.
export class MemoryCache<T> {
  private readonly entries = new Map<string, { value: T; expiresAt: number }>()
  private readonly pending = new Map<string, Promise<T>>()
  private generation = 0

  constructor(private readonly ttlMs: number, private readonly maxEntries: number) {}

  async getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key)
    if (entry && entry.expiresAt > Date.now()) {
      this.entries.delete(key)
      this.entries.set(key, entry)
      return entry.value
    }
    this.entries.delete(key)
    const existing = this.pending.get(key)
    if (existing) return existing

    const generation = this.generation
    const request = load().then((value) => {
      if (generation === this.generation) {
        this.entries.set(key, { value, expiresAt: Date.now() + this.ttlMs })
        while (this.entries.size > this.maxEntries) {
          const oldest = this.entries.keys().next().value
          if (oldest === undefined) break
          this.entries.delete(oldest)
        }
      }
      return value
    }).finally(() => {
      if (this.pending.get(key) === request) this.pending.delete(key)
    })
    this.pending.set(key, request)
    return request
  }

  clear() {
    this.generation++
    this.entries.clear()
    this.pending.clear()
  }
}

// Register read caches so successful writes can invalidate derived views together.
const readCaches = new Map<{ clear(): void }, string>()

export function createReadCache<T>(ttlMs: number, maxEntries: number, group: string) {
  const cache = new MemoryCache<T>(ttlMs, maxEntries)
  readCaches.set(cache, group)
  return cache
}

export function invalidateReadCaches(...groups: string[]) {
  for (const [cache, group] of readCaches) {
    if (!groups.length || groups.includes(group)) cache.clear()
  }
}

export function cachedRead<A extends unknown[], T>(load: (...args: A) => Promise<T>, ttlMs: number, maxEntries: number, group: string) {
  const cache = createReadCache<T>(ttlMs, maxEntries, group)
  return (...args: A) => cache.getOrLoad(JSON.stringify(args), () => load(...args))
}

export function invalidateAfterWrite<A extends unknown[], T>(write: (...args: A) => Promise<T>, ...groups: string[]) {
  return async (...args: A): Promise<T> => {
    const result = await write(...args)
    invalidateReadCaches(...groups)
    return result
  }
}
