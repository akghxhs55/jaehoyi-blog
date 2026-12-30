import path from "node:path"
import { defineConfig } from "@playwright/test"

const port = 3100

// The app reads posts from this directory instead of calling Notion.
export const notionCacheDir = path.join(
  process.cwd(),
  ".playwright",
  "notion-cache"
)

export default defineConfig({
  testDir: "./e2e",
  outputDir: ".playwright/results",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "msedge",
    colorScheme: "light",
    viewport: { width: 1400, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: process.env.PLAYWRIGHT_PRODUCTION
      ? `node node_modules/next/dist/bin/next start -p ${port}`
      : `node node_modules/next/dist/bin/next dev -p ${port}`,
    url: `http://localhost:${port}/robots.txt`,
    timeout: 120_000,
    reuseExistingServer: false,
    stdout: "ignore",
    env: {
      NODE_NO_WARNINGS: "1",
      NOTION_CACHE_DIR: notionCacheDir,
      // Empty values take priority over .env.local: stay on the in-memory stores.
      KV_URL: "",
      KV_REST_API_URL: "",
      KV_REST_API_TOKEN: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      TOKEN_FOR_REVALIDATE: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
})
