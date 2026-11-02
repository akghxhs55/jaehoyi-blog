import { Block, ImageBlock } from "notion-types"
import { defaultMapImageUrl } from "notion-utils"

// Notion refuses these through next/image, so they need a signed URL. Files
// uploaded long ago have an S3 address instead of an attachment id.
const notionFileImagePattern =
  /^https:\/\/(?:www\.)?notion\.so\/image\/(?:attachment%3a|https%3a%2f%2fprod-files-secure\.)/i

const notionFileSourcePattern =
  /^(?:attachment:[0-9a-f-]{36}:|https:\/\/prod-files-secure\.s3\.us-west-2\.amazonaws\.com\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/).+$/i

// The optimizer would freeze a GIF, and the image API refuses SVG.
const unoptimizedImagePattern = /\.(?:gif|svg)(?:\?|$)/i

export const isValidNotionFileSource = (source: string) =>
  source.length <= 2048 && notionFileSourcePattern.test(source)

type ThumbnailUrlOptions = {
  baseUrl?: string
  optimize?: boolean
}

export const getNotionThumbnailUrl = (
  url: string,
  blockId: string,
  { baseUrl = "", optimize = false }: ThumbnailUrlOptions = {}
) => {
  if (!notionFileImagePattern.test(url)) return url

  try {
    const parsed = new URL(url)
    const source = decodeURIComponent(parsed.pathname.slice("/image/".length))
    const params = new URLSearchParams({ pageId: blockId, blockId, source })
    if (optimize) params.set("optimize", "1")
    return `${baseUrl}/api/notion-image?${params.toString()}`
  } catch {
    return url
  }
}

export const createNotionImageUrlMapper =
  (pageId: string, signedUrls?: Record<string, string>) =>
  (url: string | undefined, block: Block) => {
    const signedUrl = signedUrls?.[block.id]
    // react-notion-x signs the URL before passing it here, so read the block.
    const source = [url, (block as ImageBlock).properties?.source?.[0]?.[0]].find(
      (candidate) => candidate && isValidNotionFileSource(candidate)
    )

    // The source never changes, so a new signature cannot evict the optimized
    // image from the cache, which a URL holding the signature would do.
    if (source && !unoptimizedImagePattern.test(source)) {
      const params = new URLSearchParams({
        pageId,
        blockId: block.id,
        source,
        optimize: "1",
      })
      return `/api/notion-image?${params.toString()}`
    }

    if (signedUrl || source) {
      const params = new URLSearchParams({
        pageId,
        blockId: block.id,
        ...(signedUrl && { signedUrl }),
        ...(source && { source }),
      })
      return `/api/notion-image?${params.toString()}`
    }

    return defaultMapImageUrl(url, block)
  }
