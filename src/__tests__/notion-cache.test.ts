import assert from "node:assert/strict"
import fs from "node:fs/promises"
import path from "node:path"
import { afterEach, beforeEach, describe, mock, test } from "node:test"

import {
  clearNotionFileCache,
  getNotionFetchOptions,
  withNotionFileCache,
  withNotionRetry,
} from "../apis/notion-client/notionCache"

const cacheDir = process.env.NOTION_CACHE_DIR as string
const hourMs = 60 * 60 * 1000

const countingFetcher = <T,>(value: T) => {
  const fetcher = mock.fn(async () => value)
  return fetcher
}

beforeEach(async () => {
  await fs.rm(cacheDir, { recursive: true, force: true })
})

describe("withNotionFileCache", () => {
  afterEach(() => mock.timers.reset())

  test("fetches once and serves the stored value within the TTL", async () => {
    const fetcher = countingFetcher({ title: "cached" })

    assert.deepEqual(await withNotionFileCache("key", hourMs, fetcher), {
      title: "cached",
    })
    assert.deepEqual(await withNotionFileCache("key", hourMs, fetcher), {
      title: "cached",
    })
    assert.equal(fetcher.mock.callCount(), 1)
  })

  test("fetches again after the TTL expires", async () => {
    const fetcher = countingFetcher("value")
    mock.timers.enable({ apis: ["Date"], now: 1_000_000 })

    await withNotionFileCache("key", hourMs, fetcher)
    mock.timers.tick(hourMs + 1)
    await withNotionFileCache("key", hourMs, fetcher)

    assert.equal(fetcher.mock.callCount(), 2)
  })

  test("keeps keys with unsafe characters in the cache directory", async () => {
    await withNotionFileCache("record-map:a/b", hourMs, countingFetcher(1))

    assert.deepEqual(await fs.readdir(cacheDir), ["record-map_a_b.json"])
  })

  test("coalesces concurrent fetches for the same key", async () => {
    const fetcher = mock.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      return "value"
    })

    const results = await Promise.all([
      withNotionFileCache("key", hourMs, fetcher),
      withNotionFileCache("key", hourMs, fetcher),
    ])

    assert.deepEqual(results, ["value", "value"])
    assert.equal(fetcher.mock.callCount(), 1)
  })

  test("does not cache a failure and releases the lock", async () => {
    await assert.rejects(
      withNotionFileCache("key", hourMs, async () => {
        throw new Error("notion down")
      }),
      /notion down/
    )

    assert.equal(
      await withNotionFileCache("key", hourMs, async () => "recovered"),
      "recovered"
    )
  })

  test("ignores a corrupted cache file", async () => {
    await fs.mkdir(cacheDir, { recursive: true })
    await fs.writeFile(path.join(cacheDir, "key.json"), "{not json")

    assert.equal(
      await withNotionFileCache("key", hourMs, async () => "fresh"),
      "fresh"
    )
  })

  test("still fetches when another worker holds the lock", async () => {
    await fs.mkdir(cacheDir, { recursive: true })
    await fs.writeFile(path.join(cacheDir, "key.lock"), "")

    assert.equal(
      await withNotionFileCache("key", hourMs, async () => "uncached"),
      "uncached"
    )
    await assert.rejects(fs.stat(path.join(cacheDir, "key.json")))
  })

  test("does not wait for a lock it can never create", async (t) => {
    t.mock.method(fs, "mkdir", async () => {
      throw Object.assign(new Error("read-only"), { code: "EROFS" })
    })
    const startedAt = Date.now()

    assert.equal(
      await withNotionFileCache("key", hourMs, async () => "uncached"),
      "uncached"
    )
    assert.ok(Date.now() - startedAt < 200)
  })

  test("replaces a stale lock", async () => {
    const lockPath = path.join(cacheDir, "key.lock")
    const old = new Date(Date.now() - 60_000)
    await fs.mkdir(cacheDir, { recursive: true })
    await fs.writeFile(lockPath, "")
    await fs.utimes(lockPath, old, old)

    await withNotionFileCache("key", hourMs, async () => "value")

    assert.ok(await fs.stat(path.join(cacheDir, "key.json")))
  })

  test("clearing a key forces the next read to fetch", async () => {
    const fetcher = countingFetcher("value")

    await withNotionFileCache("record-map:id", hourMs, fetcher)
    await clearNotionFileCache("record-map:id")
    await withNotionFileCache("record-map:id", hourMs, fetcher)

    assert.equal(fetcher.mock.callCount(), 2)
  })

  test("clearing a missing key does nothing", async () => {
    await assert.doesNotReject(clearNotionFileCache("missing"))
  })
})

describe("withNotionRetry", () => {
  const failingThenOk = (error: unknown, failures = 1) => {
    let attempts = 0
    return mock.fn(async () => {
      attempts += 1
      if (attempts <= failures) throw error
      return "ok"
    })
  }

  for (const [name, error] of [
    ["status 429", Object.assign(new Error("limited"), { status: 429 })],
    ["status 503", Object.assign(new Error("down"), { statusCode: 503 })],
    ["a nested response status", { response: { status: 500 } }],
    ["a 429 message", new Error("request failed with 429")],
    ["a loadPageChunk message", new Error("loadPageChunk failed")],
  ] as const) {
    test(`retries ${name}`, async () => {
      const operation = failingThenOk(error)

      assert.equal(await withNotionRetry(operation), "ok")
      assert.equal(operation.mock.callCount(), 2)
    })
  }

  test("does not retry client errors", async () => {
    const error = Object.assign(new Error("not found"), { status: 404 })
    const operation = failingThenOk(error)

    await assert.rejects(withNotionRetry(operation), error)
    assert.equal(operation.mock.callCount(), 1)
  })

  test("gives up after the maximum number of attempts", async () => {
    const error = Object.assign(new Error("down"), { status: 500 })
    const operation = failingThenOk(error, Infinity)

    await assert.rejects(withNotionRetry(operation), error)
    assert.equal(operation.mock.callCount(), 3)
  })
})

test("sends a browser user agent and a timeout to Notion", () => {
  const options = getNotionFetchOptions()

  assert.match(options.headers["user-agent"], /Mozilla/)
  assert.equal(options.timeout, 30000)
})
