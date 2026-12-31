import { createHash } from "node:crypto"
import type { ExtendedRecordMap, ImageBlock } from "notion-types"
import { getBlockValue } from "notion-utils"
import sharp from "sharp"
import { getRedis, kvSet } from "src/libs/cache/kv"
import {
  createNotionImageUrlMapper,
  getImagePreviews,
  getNotionThumbnailUrl,
  isValidNotionFileSource,
} from "src/libs/utils/notion/notionImageUrl"
import type { FeedSlice } from "src/routes/Feed/feedSlice"
import { withNotionFileCache } from "./notionCache"
import { fetchNotionImageBody, getPreviewImageUrl } from "./notionImage"

const ttl = 60 * 60 * 24 * 30
type Asset = {
  source: string
  blockId: string
  signedUrl?: string
}

// Attachment sources change on replacement, but stay stable across URL renewals.
export const previewKey = (source: string) =>
  "blur-v2-" + createHash("sha256").update(source).digest("hex")

export const encodePreview = async (input: Buffer) => {
  const bytes = await sharp(input, { limitInputPixels: 40_000_000 })
    .autoOrient()
    .resize(32, 32, { fit: "inside", withoutEnlargement: true })
    .blur(5.8)
    .webp({ quality: 85 })
    .toBuffer()
  return "data:image/webp;base64," + bytes.toString("base64")
}

async function generate(asset: Asset) {
  const url = await getPreviewImageUrl(
    asset.blockId,
    asset.source,
    asset.signedUrl
  )
  if (!url) throw new Error("Missing image")
  const image = await fetchNotionImageBody(url, (input, init) =>
    fetch(input, {
      ...init,
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    })
  )
  if (!image) throw new Error("Invalid image")
  return encodePreview(Buffer.from(image.body))
}

async function loadPreviews(assets: Asset[], cacheOnly = false) {
  const unique = new Map(assets.map((asset) => [asset.source, asset]))
  const sources = [...unique.keys()]
  const results = new Map<string, string>()
  if (!sources.length) return results

  const cached = await getRedis()
    ?.mget<(string | null)[]>(...sources.map(previewKey))
    .catch(() => null)
  const missing = sources.filter((source, index) => {
    const value = cached?.[index]
    if (!value) return true
    results.set(source, value)
    return false
  })
  if (cacheOnly) return results

  // Bound concurrent downloads and decodes even for screenshot-heavy articles.
  const deadline = Date.now() + 12000
  const queue = missing.values()
  async function worker() {
    for (const source of queue) {
      if (Date.now() >= deadline) return
      const key = previewKey(source)
      try {
        const value = await withNotionFileCache(key, ttl * 1000, () =>
          generate(unique.get(source)!)
        )
        results.set(source, value)
        await kvSet(key, value, ttl)
      } catch {
        // A failed preview must never prevent rendering or cache a failure.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, missing.length) }, worker))
  return results
}

export async function articlePreviews(
  pageId: string,
  recordMap: ExtendedRecordMap
) {
  const assets: Asset[] = []
  for (const entry of Object.values(recordMap.block)) {
    const block = getBlockValue(entry)
    if (block?.type !== "image" || !block.format?.block_aspect_ratio) continue
    const source = (block as ImageBlock).properties?.source?.[0]?.[0]
    if (!source || !isValidNotionFileSource(source) || /\.svg$/i.test(source))
      continue
    assets.push({
      source,
      blockId: block.id,
      signedUrl: recordMap.signed_urls?.[block.id],
    })
  }
  return getImagePreviews(
    recordMap,
    createNotionImageUrlMapper(pageId, recordMap.signed_urls),
    await loadPreviews(assets)
  )
}

export async function withThumbnails(
  slice: FeedSlice,
  cacheOnly = false
): Promise<FeedSlice> {
  const assets = slice.posts.flatMap(({ id, thumbnail }) => {
    if (!thumbnail) return []
    const url = getNotionThumbnailUrl(thumbnail, id)
    if (!url.startsWith("/api/notion-image?")) return []
    const source = new URLSearchParams(url.split("?")[1]).get("source")
    return source && isValidNotionFileSource(source) && !/\.svg$/i.test(source)
      ? [{ source, blockId: id }]
      : []
  })
  const previews = await loadPreviews(assets, cacheOnly)
  const byPost = new Map(
    assets.map((asset) => [asset.blockId, previews.get(asset.source)])
  )
  return {
    ...slice,
    posts: slice.posts.map((post) => {
      const blurDataURL = byPost.get(post.id)
      return blurDataURL ? { ...post, blurDataURL } : post
    }),
  }
}
