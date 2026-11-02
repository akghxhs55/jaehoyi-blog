// Preloaded before every test file (see the "test" script in package.json).
// Keeps tests deterministic and guarantees they never reach real services.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { mock } from "node:test"

for (const key of [
  "KV_URL",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "TOKEN_FOR_REVALIDATE",
  "VERCEL",
]) {
  delete process.env[key]
}

process.env.TZ = "UTC"
process.env.NOTION_PAGE_ID = "11111111111141118111111111111111"

// Each test file runs in its own process and gets its own Notion file cache.
const notionCacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "notion-cache-"))
process.env.NOTION_CACHE_DIR = notionCacheDir
process.on("exit", () => {
  fs.rmSync(notionCacheDir, { recursive: true, force: true })
})

globalThis.fetch = (async (input: Parameters<typeof fetch>[0]) => {
  throw new Error(`Unexpected network request in a test: ${String(input)}`)
}) as typeof fetch

// next/font is replaced by the Next.js compiler and has no runtime behavior.
const fakeFont = () => ({ className: "", style: { fontFamily: "serif" } })
mock.module("next/font/google", {
  exports: { Noto_Color_Emoji: fakeFont },
} as never)
mock.module("next/font/local", { exports: { default: fakeFont } } as never)

// Stylesheets are handled by the Next.js bundler, and Node cannot load them.
for (const stylesheet of [
  "katex/dist/katex.min.css",
  "prismjs/themes/prism-tomorrow.css",
  "react-notion-x/src/styles.css",
]) {
  mock.module(stylesheet, { exports: {} } as never)
}
