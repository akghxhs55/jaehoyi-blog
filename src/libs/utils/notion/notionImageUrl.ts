import { Block } from "notion-types"
import { defaultMapImageUrl } from "notion-utils"

const notionAttachmentImagePattern =
  /^https:\/\/(?:www\.)?notion\.so\/image\/attachment%3a/i

type ThumbnailUrlOptions = {
  baseUrl?: string
  optimize?: boolean
}

export const getNotionThumbnailUrl = (
  url: string,
  blockId: string,
  { baseUrl = "", optimize = false }: ThumbnailUrlOptions = {}
) => {
  if (!notionAttachmentImagePattern.test(url)) return url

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
    const source = url?.startsWith("attachment:") ? url : undefined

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
