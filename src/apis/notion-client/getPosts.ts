import { CONFIG } from "site.config"
import { NotionAPI } from "notion-client"
import { getBlockValue, idToUuid } from "notion-utils"

import getAllPageIds from "src/libs/utils/notion/getAllPageIds"
import { getPostDate } from "src/libs/utils/notion/postDate"
import { kvDel, kvGet, kvSet } from "src/libs/cache/kv"
import { TPosts } from "src/types"
import getPageProperties, { UserCache } from "./getPageProperties"
import {
  clearNotionFileCache,
  getNotionFetchOptions,
  withNotionFileCache,
  withNotionRetry,
} from "./notionCache"

const POSTS_KEY = "notion:posts"
const POSTS_FILE_KEY = "posts"
const ttlSec = CONFIG.revalidateTime
const ttlMs = ttlSec * 1000

// Simple in-memory cache to avoid hitting Notion on every request (per instance)
let postsCache: { data: TPosts; ts: number } | null = null

export const getPosts = async () => {
  const now = Date.now()

  // 1) Try global KV cache first (works across instances and restarts)
  const kvCached = await kvGet<TPosts>(POSTS_KEY)
  if (Array.isArray(kvCached)) {
    postsCache = { data: kvCached, ts: now }
    return kvCached
  }

  // 2) Fall back to the per-instance memory cache
  if (postsCache && now - postsCache.ts < ttlMs) {
    return postsCache.data
  }

  // 3) Fall back to the file cache, then to Notion itself
  return withNotionFileCache<TPosts>(POSTS_FILE_KEY, ttlMs, async () => {
    const posts = await getPostsFromNotion()
    postsCache = { data: posts, ts: now }
    // An empty list is stored too, so a wrong page id does not hit Notion repeatedly.
    await kvSet<TPosts>(POSTS_KEY, posts, ttlSec)
    return posts
  })
}

export const clearPostsCache = async () => {
  postsCache = null
  await Promise.all([kvDel(POSTS_KEY), clearNotionFileCache(POSTS_FILE_KEY)])
}

async function getPostsFromNotion(): Promise<TPosts> {
  const pageId = CONFIG.notionConfig.pageId as string
  const api = new NotionAPI()

  const response = await withNotionRetry(() =>
    // Thumbnails are signed when requested, so nothing reads signed_urls here.
    api.getPage(pageId, {
      ofetchOptions: getNotionFetchOptions(),
      signFileUrls: false,
    })
  )

  const { block } = response
  const rootType = getBlockValue(block[idToUuid(pageId)])?.type
  if (rootType !== "collection_view_page" && rootType !== "collection_view") {
    return []
  }

  const { schema } = getBlockValue(Object.values(response.collection)[0]) ?? {}
  const users: UserCache = new Map()
  const posts: TPosts = []

  for (const id of getAllPageIds(response)) {
    const properties = await getPageProperties(id, block, schema ?? {}, users)
    const blockValue = getBlockValue(block[id])
    const lastEditedTime = blockValue?.last_edited_time

    posts.push({
      ...properties,
      createdTime: new Date(blockValue?.created_time ?? NaN).toString(),
      // Left out when unknown: page props cannot hold undefined.
      ...(lastEditedTime && {
        lastEditedTime: new Date(lastEditedTime).toISOString(),
      }),
      fullWidth: blockValue?.format?.page_full_width ?? false,
    })
  }

  return posts.sort(
    (a, b) =>
      new Date(getPostDate(b)).getTime() - new Date(getPostDate(a)).getTime()
  )
}
