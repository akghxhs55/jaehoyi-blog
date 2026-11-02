// Lightweight wrapper around @upstash/redis. Without Redis credentials (local
// development) the helpers below are no-ops and getRedis() returns null.
import { Redis } from "@upstash/redis"

let cachedClient: Redis | null | undefined

export function getRedis() {
  if (cachedClient !== undefined) return cachedClient

  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

  try {
    cachedClient = url && token ? new Redis({ url, token }) : null
  } catch {
    cachedClient = null
  }
  return cachedClient
}

export async function kvGet<T = unknown>(key: string): Promise<T | null> {
  try {
    return (await getRedis()?.get<T>(key)) ?? null
  } catch {
    return null
  }
}

export async function kvSet<T = unknown>(
  key: string,
  value: T,
  ex?: number
): Promise<boolean> {
  const client = getRedis()
  if (!client) return false
  try {
    await client.set(key, value, ex ? { ex } : undefined)
    return true
  } catch {
    return false
  }
}

export async function kvDel(...keys: string[]): Promise<boolean> {
  const client = getRedis()
  if (!client || keys.length === 0) return false
  try {
    await client.del(...keys)
    return true
  } catch {
    return false
  }
}
