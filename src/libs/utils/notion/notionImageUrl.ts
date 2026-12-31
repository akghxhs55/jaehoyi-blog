import {
  Block,
  ExtendedRecordMap,
  ImageBlock,
  PreviewImage,
} from "notion-types"
import { defaultMapImageUrl, getBlockValue } from "notion-utils"

// Notion refuses these through next/image, so they need a signed URL. Files
// uploaded long ago have an S3 address instead of an attachment id.
const notionFileImagePattern =
  /^https:\/\/(?:www\.)?notion\.so\/image\/(?:attachment%3a|https%3a%2f%2fprod-files-secure\.)/i

const notionFileSourcePattern =
  /^(?:attachment:[0-9a-f-]{36}:|https:\/\/prod-files-secure\.s3\.us-west-2\.amazonaws\.com\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/).+$/i

// The optimizer would freeze a GIF, and the image API refuses SVG.
const unoptimizedImagePattern = /\.(?:gif|svg)(?:\?|$)/i

// Only the ratio matters: CSS sets the displayed width.
const PREVIEW_WIDTH = 1000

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

// A bookmark's cover can be a file of the page it links to. Notion only serves
// that file under the page's id, but react-notion-x rewrites the URL it passes
// to the mapper with the bookmark's id, so read the original from the block.
const getBookmarkCover = (url: string | undefined, block: Block) => {
  const cover = block.type === "bookmark" && block.format?.bookmark_cover
  if (!url || !cover) return undefined

  try {
    return new URL(url).pathname === new URL(cover).pathname ? cover : undefined
  } catch {
    return undefined
  }
}

export const createNotionImageUrlMapper =
  (pageId: string, signedUrls?: Record<string, string>) =>
  (url: string | undefined, block: Block) => {
    const bookmarkCover = getBookmarkCover(url, block)
    if (bookmarkCover) return bookmarkCover

    const signedUrl = signedUrls?.[block.id]
    // react-notion-x signs the URL before passing it here, so read the block.
    const source = [
      url,
      (block as ImageBlock).properties?.source?.[0]?.[0],
    ].find((candidate) => candidate && isValidNotionFileSource(candidate))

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

/**
 * Gives each image block a size, so the browser can reserve its space before
 * the image loads. Notion's aspect ratio matches the file, unlike block_height.
 * react-notion-x looks these up by the URL that mapImageUrl returns.
 */
export const getImagePreviews = (
  recordMap: ExtendedRecordMap,
  mapImageUrl: ReturnType<typeof createNotionImageUrlMapper>,
  previews?: ReadonlyMap<string, string>
) =>
  Object.fromEntries(
    Object.values(recordMap.block).flatMap((entry) => {
      const block = getBlockValue(entry)
      if (block?.type !== "image") return []

      const source = (block as ImageBlock).properties?.source?.[0]?.[0]
      const aspectRatio = block.format?.block_aspect_ratio
      if (!source || !aspectRatio) return []
      const url = mapImageUrl(source, block)
      if (!url) return []

      const preview: PreviewImage = {
        originalWidth: PREVIEW_WIDTH,
        originalHeight: Math.round(PREVIEW_WIDTH * aspectRatio),
        dataURIBase64: previews?.get(source) ?? "",
      }
      return [[url, preview]]
    })
  )
