import { NotionAPI } from "notion-client"

import { isValidNotionFileSource } from "src/libs/utils/notion/notionImageUrl"
import { clearRecordMapCache, getRecordMap } from "./getRecordMap"
import { getNotionFetchOptions, withNotionRetry } from "./notionCache"

export const notionIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const refreshBufferMs = 5 * 60 * 1000
const fallbackCacheTtlMs = 5 * 60 * 1000
const memoryCacheTtlMs = 30 * 60 * 1000
const maxCdnCacheTtlSec = 6 * 60 * 60
const maxMemoryCacheEntries = 50
const maxOptimizedSourceBytes = 15 * 1024 * 1024

type SignedUrls = Record<string, string>
type RecordMapWithSignedUrls = { signed_urls?: SignedUrls }
type ResolveImageOptions = {
  signedUrl?: string
  source?: string
}

export { isValidNotionFileSource }

const getNotionFileProxyUrl = (source: string, blockId: string) => {
  const url = new URL(
    `/image/${encodeURIComponent(source)}`,
    "https://www.notion.so"
  )
  url.searchParams.set("table", "block")
  url.searchParams.set("id", blockId)
  url.searchParams.set("cache", "v2")
  return url.toString()
}

export const isAllowedNotionImageUrl = (url: string) => {
  try {
    const { hostname, protocol } = new URL(url)
    return (
      protocol === "https:" &&
      (hostname === "file.notion.so" ||
        hostname === "file.notion.com" ||
        hostname === "img.notionusercontent.com" ||
        hostname.endsWith(".amazonaws.com"))
    )
  } catch {
    return false
  }
}

export const notionImageUrlExpiresAt = (url: string) => {
  try {
    const parsed = new URL(url)
    const expirationTimestamp = parsed.searchParams.get("expirationTimestamp")
    const expirationSeconds = parsed.searchParams.get("exp")
    const expiresAt = expirationTimestamp
      ? Number(expirationTimestamp)
      : expirationSeconds
        ? Number(expirationSeconds) * 1000
        : null

    return expiresAt !== null && Number.isFinite(expiresAt) ? expiresAt : null
  } catch {
    return null
  }
}

export const notionImageUrlExpiresSoon = (url: string, now = Date.now()) => {
  const expiresAt = notionImageUrlExpiresAt(url)
  return expiresAt !== null && expiresAt <= now + refreshBufferMs
}

export const getNotionImageCacheControl = (url: string, now = Date.now()) => {
  const expiresAt = notionImageUrlExpiresAt(url)
  const safeTtlSec = expiresAt
    ? Math.floor((expiresAt - now - refreshBufferMs) / 1000)
    : fallbackCacheTtlMs / 1000
  const sharedMaxAge = Math.max(60, Math.min(maxCdnCacheTtlSec, safeTtlSec))
  const staleWhileRevalidate = Math.min(300, sharedMaxAge)

  return `public, max-age=60, s-maxage=${sharedMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`
}

type NotionImageResolverOptions = {
  clearRecordMap: (pageId: string) => Promise<unknown>
  loadRecordMap: (pageId: string) => Promise<RecordMapWithSignedUrls>
  now?: () => number
  resolveAttachment?: (
    blockId: string,
    source: string
  ) => Promise<string | undefined>
  signFileUrl?: (blockId: string, source: string) => Promise<string | undefined>
}

export const createNotionImageResolver = ({
  clearRecordMap,
  loadRecordMap,
  now = Date.now,
  resolveAttachment,
  signFileUrl,
}: NotionImageResolverOptions) => {
  const pageCache = new Map<
    string,
    { expiresAt: number; signedUrls: SignedUrls }
  >()
  const pageLoads = new Map<string, Promise<SignedUrls>>()

  const cacheSignedUrls = (pageId: string, signedUrls: SignedUrls) => {
    const currentTime = now()
    const signedUrlExpirations = Object.values(signedUrls)
      .map(notionImageUrlExpiresAt)
      .filter((expiresAt): expiresAt is number => expiresAt !== null)
    const earliestSafeExpiration = signedUrlExpirations.length
      ? Math.min(...signedUrlExpirations) - refreshBufferMs
      : currentTime + fallbackCacheTtlMs

    if (!pageCache.has(pageId) && pageCache.size >= maxMemoryCacheEntries) {
      const oldestPageId = pageCache.keys().next().value
      if (oldestPageId) pageCache.delete(oldestPageId)
    }

    pageCache.set(pageId, {
      expiresAt: Math.min(
        currentTime + memoryCacheTtlMs,
        earliestSafeExpiration
      ),
      signedUrls,
    })
  }

  const loadSignedUrls = async (pageId: string, refresh = false) => {
    const cached = pageCache.get(pageId)
    if (!refresh && cached && cached.expiresAt > now()) {
      return cached.signedUrls
    }

    const pendingLoad = pageLoads.get(pageId)
    if (pendingLoad) return pendingLoad

    const load = (async () => {
      if (refresh) await clearRecordMap(pageId)
      const recordMap = await loadRecordMap(pageId)
      const signedUrls = recordMap.signed_urls || {}
      cacheSignedUrls(pageId, signedUrls)
      return signedUrls
    })()

    pageLoads.set(pageId, load)
    try {
      return await load
    } finally {
      if (pageLoads.get(pageId) === load) pageLoads.delete(pageId)
    }
  }

  return async (
    pageId: string,
    blockId: string,
    { signedUrl: providedSignedUrl, source }: ResolveImageOptions = {}
  ) => {
    if (
      providedSignedUrl &&
      isAllowedNotionImageUrl(providedSignedUrl) &&
      !notionImageUrlExpiresSoon(providedSignedUrl, now())
    ) {
      return providedSignedUrl
    }

    if (source && isValidNotionFileSource(source)) {
      try {
        const signedUrl = await signFileUrl?.(blockId, source)
        if (signedUrl && isAllowedNotionImageUrl(signedUrl)) return signedUrl
      } catch {
        // The unofficial signing endpoint can be blocked in serverless regions.
      }

      try {
        const resolvedUrl = await resolveAttachment?.(blockId, source)
        if (resolvedUrl && isAllowedNotionImageUrl(resolvedUrl)) {
          return resolvedUrl
        }
      } catch {
        // Fall through to the record-map refresh path.
      }
    }

    let signedUrls = await loadSignedUrls(pageId)
    let signedUrl = signedUrls[blockId]

    if (!signedUrl || notionImageUrlExpiresSoon(signedUrl, now())) {
      signedUrls = await loadSignedUrls(pageId, true)
      signedUrl = signedUrls[blockId]
    }

    return signedUrl
  }
}

const signNotionFileUrl = async (
  blockId: string,
  source: string,
  options = getNotionFetchOptions()
) => {
  const api = new NotionAPI()
  const response = await api.getSignedFileUrls(
    [{ permissionRecord: { table: "block", id: blockId }, url: source }],
    options
  )
  return response.signedUrls?.[0] ?? undefined
}

const resolveNotionAttachment = async (
  blockId: string,
  source: string,
  { headers, timeout } = getNotionFetchOptions()
) => {
  const response = await fetch(getNotionFileProxyUrl(source, blockId), {
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(timeout),
  })
  const location = response.headers.get("location")

  if (
    response.status >= 300 &&
    response.status < 400 &&
    location &&
    isAllowedNotionImageUrl(location)
  ) {
    return location
  }

  return undefined
}

// Previews are optional. Avoid the original image resolver's retries, build
// request lock and full page reload when a signature is missing or stale.
export async function getPreviewImageUrl(
  blockId: string,
  source: string,
  signedUrl?: string
) {
  if (
    signedUrl &&
    isAllowedNotionImageUrl(signedUrl) &&
    !notionImageUrlExpiresSoon(signedUrl)
  )
    return signedUrl
  const options = { ...getNotionFetchOptions(), timeout: 2500 }
  const url = await signNotionFileUrl(blockId, source, options).catch(
    () => undefined
  )
  if (url && isAllowedNotionImageUrl(url)) return url
  return resolveNotionAttachment(blockId, source, options)
}

export const fetchNotionImageBody = async (
  url: string,
  fetchImage: typeof fetch = fetch
) => {
  const { headers, timeout } = getNotionFetchOptions()
  const response = await fetchImage(url, {
    headers,
    redirect: "follow",
    signal: AbortSignal.timeout(timeout),
  })
  const contentType = response.headers.get("content-type")?.split(";", 1)[0]
  const declaredLength = Number(response.headers.get("content-length"))

  // SVG can run scripts when opened from this origin, and next/image rejects it.
  if (
    !response.ok ||
    !contentType?.startsWith("image/") ||
    contentType === "image/svg+xml" ||
    (Number.isFinite(declaredLength) &&
      declaredLength > maxOptimizedSourceBytes)
  ) {
    return undefined
  }

  const body = await response.arrayBuffer()
  if (body.byteLength > maxOptimizedSourceBytes) return undefined

  return { body, contentType }
}

export const getSignedImageUrl = createNotionImageResolver({
  clearRecordMap: clearRecordMapCache,
  loadRecordMap: getRecordMap,
  resolveAttachment: resolveNotionAttachment,
  signFileUrl: (id, source) =>
    withNotionRetry(() => signNotionFileUrl(id, source)),
})
