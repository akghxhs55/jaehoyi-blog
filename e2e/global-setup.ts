import fs from "node:fs/promises"
import path from "node:path"

import { notionCacheDir } from "../playwright.config"
import { makeRecordMap, posts } from "./fixtures"

const writeCacheEntry = (fileName: string, data: unknown) =>
  fs.writeFile(
    path.join(notionCacheDir, fileName),
    JSON.stringify({ ts: Date.now(), data })
  )

// Uses the file format of withNotionFileCache, so no request reaches Notion.
export default async function globalSetup() {
  await fs.rm(notionCacheDir, { recursive: true, force: true })
  await fs.mkdir(notionCacheDir, { recursive: true })

  await writeCacheEntry("posts.json", posts)
  await Promise.all(
    posts.map((post, index) =>
      writeCacheEntry(
        `record-map_${post.id}.json`,
        makeRecordMap(post, index + 1)
      )
    )
  )
}
