import { randomUUID } from "node:crypto"
import type { NextApiRequest, NextApiResponse } from "next"
import xss from "xss"
import { getRedis } from "src/libs/cache/kv"
import { CommentData } from "src/types"

const MAX_SLUG_LENGTH = 256
const MAX_AUTHOR_LENGTH = 50
const MAX_CONTENT_LENGTH = 1000
const RATE_LIMIT_SEC = 60

// Local in-memory fallback (dev only, non-persistent)
const memoryComments = new Map<string, string[]>()

const commentsKey = (slug: string) => `comments:${slug}`

// Authors are stripped of all markup. Content stays as written: it is only ever
// rendered as text.
const sanitizeAuthor = (author: string) =>
  xss(author, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ["script"],
  })

const parseComment = (item: unknown): CommentData | null => {
  try {
    // Upstash deserializes stored JSON; the in-memory fallback keeps strings
    const parsed = typeof item === "string" ? JSON.parse(item) : item
    if (!parsed || typeof parsed !== "object") return null

    const comment = parsed as CommentData
    return { ...comment, author: sanitizeAuthor(comment.author || "") }
  } catch {
    return null
  }
}

const readComments = async (slug: string) => {
  const key = commentsKey(slug)
  const redis = getRedis()
  const rawComments: unknown[] = redis
    ? await redis.lrange(key, 0, -1)
    : (memoryComments.get(key) ?? [])

  return rawComments
    .map(parseComment)
    .filter((comment) => comment !== null)
    .sort((a, b) => b.date - a.date)
}

const appendComment = async (slug: string, comment: CommentData) => {
  const key = commentsKey(slug)
  const value = JSON.stringify(comment)
  const redis = getRedis()

  if (redis) {
    await redis.rpush(key, value)
  } else {
    memoryComments.set(key, [...(memoryComments.get(key) ?? []), value])
  }
}

const getClientIp = (req: NextApiRequest) => {
  // Vercel overwrites x-forwarded-for, so a client cannot forge this address.
  // Behind another proxy, check that it does the same before trusting it.
  const forwardedFor = [req.headers["x-forwarded-for"] ?? []].flat()[0]
  return forwardedFor?.split(",")[0].trim() || req.socket.remoteAddress || "unknown"
}

const isRateLimited = async (req: NextApiRequest) => {
  try {
    // SET NX answers null when the key exists, without a separate read.
    const allowed = await getRedis()?.set(`rate_limit:${getClientIp(req)}`, "1", {
      ex: RATE_LIMIT_SEC,
      nx: true,
    })
    return allowed === null
  } catch {
    return false
  }
}

const handleGet = async (req: NextApiRequest, res: NextApiResponse) => {
  const { slug } = req.query
  if (!slug || typeof slug !== "string") {
    return res.status(400).json({ error: "slug is required" })
  }

  try {
    const comments = await readComments(slug)
    // Serve from the CDN for 5 minutes, then stale for 10 while updating,
    // which keeps KV reads low during high traffic.
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600"
    )
    return res.status(200).json(comments)
  } catch (error) {
    console.error(error)
    // Do not let the CDN keep an empty list after a temporary failure.
    res.setHeader("Cache-Control", "no-store")
    return res.status(200).json([])
  }
}

const handlePost = async (req: NextApiRequest, res: NextApiResponse) => {
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  )

  const { slug, author, content } = req.body ?? {}
  if (
    !slug ||
    typeof slug !== "string" ||
    typeof content !== "string" ||
    !content.trim()
  ) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  if (slug.length > MAX_SLUG_LENGTH) {
    return res.status(400).json({ error: "Slug is too long" })
  }

  if (process.env.NODE_ENV === "production" && !getRedis()) {
    return res
      .status(503)
      .json({ error: "Service unavailable: KV not configured" })
  }

  if (await isRateLimited(req)) {
    return res
      .status(429)
      .json({ error: "Too many requests. Please try again later." })
  }

  const comment: CommentData = {
    id: randomUUID(),
    date: Date.now(),
    author: sanitizeAuthor(String(author || "Anonymous")).slice(
      0,
      MAX_AUTHOR_LENGTH
    ),
    content: content.slice(0, MAX_CONTENT_LENGTH),
  }

  try {
    await appendComment(slug, comment)
  } catch {
    return res.status(500).json({ error: "Failed to save comment" })
  }

  return res.status(200).json(comment)
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") return handleGet(req, res)
  if (req.method === "POST") return handlePost(req, res)

  res.setHeader("Allow", "GET, POST")
  return res.status(405).json({ error: "Method Not Allowed" })
}
