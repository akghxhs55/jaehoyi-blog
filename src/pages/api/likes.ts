import type { NextApiRequest, NextApiResponse } from "next"
import { clientIp } from "src/libs/clientIp"
import { getRedis } from "src/libs/cache/kv"

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } }

const MAX_SLUG_LENGTH = 256
const MAX_BATCH_SIZE = 50

// Local in-memory fallback (dev only, non-persistent)
const memoryCounts = new Map<string, number>()

const countKey = (slug: string) => `likes:count:${slug}`

const normalizeSlugs = (values: string[]) =>
  values.map((slug) => slug.trim()).filter(Boolean)

const readCounts = async (slugs: string[]) => {
  const keys = slugs.map(countKey)
  const redis = getRedis()

  try {
    const counts = redis
      ? await redis.mget<(number | null)[]>(...keys)
      : keys.map((key) => memoryCounts.get(key))

    return counts.map((count) => Number(count) || 0)
  } catch {
    return keys.map(() => 0)
  }
}

const changeCount = async (slug: string, nextLiked: boolean) => {
  const key = countKey(slug)
  const redis = getRedis()

  if (!redis) {
    const likes = Math.max(
      0,
      (memoryCounts.get(key) ?? 0) + (nextLiked ? 1 : -1)
    )
    memoryCounts.set(key, likes)
    return likes
  }

  const likes = nextLiked ? await redis.incr(key) : await redis.decr(key)
  if (likes >= 0) return likes

  await redis.set(key, 0)
  return 0
}

const getSlugsFromQuery = ({ slug, slugs }: NextApiRequest["query"]) => {
  if (typeof slugs === "string") {
    return { isBatch: true, slugs: normalizeSlugs(slugs.split(",")) }
  }

  const single = normalizeSlugs([slug ?? []].flat())
  return { isBatch: single.length > 1, slugs: single }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader("Cache-Control", "no-store")

  if (req.method === "GET") {
    const { isBatch, slugs } = getSlugsFromQuery(req.query)
    if (slugs.length === 0) {
      return res.status(400).json({ error: "slug is required" })
    }

    const requested = slugs.slice(0, MAX_BATCH_SIZE)
    const counts = await readCounts(requested)

    if (isBatch) {
      return res.status(200).json({
        counts: Object.fromEntries(
          requested.map((slug, index) => [slug, counts[index]])
        ),
      })
    }

    return res.status(200).json({ slug: requested[0], likes: counts[0] })
  }

  if (req.method === "POST") {
    const { slug, nextLiked } = (req.body ?? {}) as {
      slug?: unknown
      nextLiked?: unknown
    }

    if (
      !slug ||
      typeof slug !== "string" ||
      !slug.trim() ||
      slug.length > MAX_SLUG_LENGTH ||
      typeof nextLiked !== "boolean"
    ) {
      return res.status(400).json({ error: "slug and nextLiked are required" })
    }

    // In production, require KV to be available to guarantee persistence
    if (process.env.NODE_ENV === "production" && !getRedis()) {
      return res
        .status(503)
        .json({ error: "Service unavailable: KV not configured" })
    }

    try {
      const redis = getRedis()
      if (redis) {
        const key = `rate_limit:likes:${clientIp(req)}`
        // Establish an expiring counter before incrementing it.
        const [, count] = await redis
          .multi()
          .set(key, 0, { nx: true, ex: 60 })
          .incr(key)
          .exec()
        if (count > 30) {
          res.setHeader("Retry-After", "60")
          return res.status(429).json({ error: "Too many requests" })
        }
      }
      const likes = await changeCount(slug, nextLiked)
      return res.status(200).json({ slug, likes, liked: nextLiked })
    } catch {
      return res.status(500).json({ error: "failed to update likes" })
    }
  }

  res.setHeader("Allow", "GET, POST")
  return res.status(405).json({ error: "Method Not Allowed" })
}
