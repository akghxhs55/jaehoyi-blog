import { mockModule } from "./mockModule"

type SetOptions = { ex?: number; nx?: boolean }

/** In-memory stand-in for the subset of @upstash/redis this project uses. */
export class FakeRedis {
  values = new Map<string, unknown>()
  lists = new Map<string, unknown[]>()
  setOptions = new Map<string, SetOptions | undefined>()
  calls: string[] = []
  failing = false

  private record(command: string) {
    this.calls.push(command)
    if (this.failing) throw new Error("redis unavailable")
  }

  reset() {
    this.values.clear()
    this.lists.clear()
    this.setOptions.clear()
    this.calls = []
    this.failing = false
  }

  async get(key: string) {
    this.record("get")
    return this.values.has(key) ? this.values.get(key) : null
  }

  async mget(...keys: string[]) {
    this.record("mget")
    return keys.map((key) => this.values.get(key) ?? null)
  }

  async set(key: string, value: unknown, options?: SetOptions) {
    this.record("set")
    if (options?.nx && this.values.has(key)) return null
    this.values.set(key, value)
    this.setOptions.set(key, options)
    return "OK"
  }

  async del(...keys: string[]) {
    this.record("del")
    keys.forEach((key) => this.values.delete(key))
    return keys.length
  }

  multi() {
    const queue: (() => Promise<unknown>)[] = []
    const transaction = {
      set: (key: string, value: unknown, options: SetOptions) => {
        queue.push(() => this.set(key, value, options))
        return transaction
      },
      incr: (key: string) => {
        queue.push(() => this.incr(key))
        return transaction
      },
      exec: async () => {
        const results = []
        for (const run of queue) results.push(await run())
        return results
      },
    }
    return transaction
  }

  async incr(key: string) {
    this.record("incr")
    const next = Number(this.values.get(key) || 0) + 1
    this.values.set(key, next)
    return next
  }

  async decr(key: string) {
    this.record("decr")
    const next = Number(this.values.get(key) || 0) - 1
    this.values.set(key, next)
    return next
  }

  async lrange(key: string, start: number, stop: number) {
    this.record("lrange")
    const list = this.lists.get(key) || []
    return list.slice(start, stop === -1 ? undefined : stop + 1)
  }

  async rpush(key: string, ...elements: unknown[]) {
    this.record("rpush")
    const list = this.lists.get(key) || []
    list.push(...elements)
    this.lists.set(key, list)
    return list.length
  }
}

/** Enables KV mode: the app code will construct this fake as its Redis client. */
export const installFakeRedis = () => {
  const redis = new FakeRedis()

  process.env.KV_REST_API_URL = "https://fake-redis.test"
  process.env.KV_REST_API_TOKEN = "fake-token"
  mockModule("@upstash/redis", {
    Redis: function Redis() {
      return redis
    },
  })

  return redis
}
