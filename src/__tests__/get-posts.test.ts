import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, mock, test } from "node:test"

import { installFakeRedis } from "./helpers/fakeRedis"
import { mockModule } from "./helpers/mockModule"
import {
  BLOCK_SHAPES,
  makeCollectionPage,
  makePostBlock,
  ROOT_ID,
} from "./helpers/notionRecordMap"

const redis = installFakeRedis()
const notion = {
  getPage: mock.fn(
    async (_id: string, _options?: unknown): Promise<unknown> =>
      makeCollectionPage([])
  ),
}

mockModule("notion-client", {
  NotionAPI: class {
    getPage = (id: string, options?: unknown) => notion.getPage(id, options)
  },
})

const loadPosts = () => import("../apis/notion-client/getPosts")
const ttlSeconds = 21600

const serveNotionPage = (page: unknown) => {
  notion.getPage.mock.mockImplementation(async () => page)
}

beforeEach(async () => {
  const { clearPostsCache } = await loadPosts()
  await clearPostsCache()
  redis.reset()
  notion.getPage.mock.resetCalls()
  serveNotionPage(makeCollectionPage([makePostBlock("a")]))
})

afterEach(() => mock.timers.reset())

for (const shape of BLOCK_SHAPES) {
  describe(`loading posts from ${shape} Notion blocks`, () => {
    test("converts the database rows into posts", async () => {
      const { getPosts } = await loadPosts()
      serveNotionPage(
        makeCollectionPage(
          [
            makePostBlock(
              "a",
              { tags: [["x,y"]] },
              { format: { page_full_width: true } }
            ),
          ],
          shape
        )
      )

      const [post] = await getPosts()

      assert.equal(post.id, "a")
      assert.equal(post.slug, "slug-a")
      assert.deepEqual(post.tags, ["x", "y"])
      assert.equal(post.fullWidth, true)
      assert.equal(
        new Date(post.createdTime).getTime(),
        Date.UTC(2026, 0, 1)
      )
    })

    test("reads the last edit time when Notion provides one", async () => {
      const { getPosts } = await loadPosts()
      serveNotionPage(
        makeCollectionPage(
          [
            makePostBlock("edited", {}, { last_edited_time: Date.UTC(2026, 6, 1) }),
            makePostBlock("untouched"),
          ],
          shape
        )
      )

      const posts = await getPosts()
      const byId = Object.fromEntries(posts.map((post) => [post.id, post]))

      assert.equal(byId.edited.lastEditedTime, "2026-07-01T00:00:00.000Z")
      // Page props cannot hold undefined, so the key must be absent.
      assert.equal("lastEditedTime" in byId.untouched, false)
    })

    test("sorts by date and falls back to the created time", async () => {
      const { getPosts } = await loadPosts()
      const date = (start_date: string) => [
        ["‣", [["d", { type: "date", start_date }]]],
      ]
      serveNotionPage(
        makeCollectionPage(
          [
            makePostBlock("old", { date: date("2025-01-01") }),
            makePostBlock("created-only"),
            makePostBlock("new", { date: date("2026-06-01") }),
          ],
          shape
        )
      )

      const posts = await getPosts()

      assert.deepEqual(
        posts.map((post) => post.id),
        ["new", "created-only", "old"]
      )
    })

    test("returns no posts when the root page is not a database", async () => {
      const { getPosts } = await loadPosts()
      const page = makeCollectionPage([], shape, "page")
      serveNotionPage(page)

      assert.deepEqual(await getPosts(), [])
    })
  })
}

test("requests the configured root page", async () => {
  const { getPosts } = await loadPosts()

  await getPosts()

  assert.equal(
    notion.getPage.mock.calls[0].arguments[0].replace(/-/g, ""),
    ROOT_ID.replace(/-/g, "")
  )
})

test("does not sign file URLs that nothing reads", async () => {
  const { getPosts } = await loadPosts()

  await getPosts()

  assert.deepEqual(
    (notion.getPage.mock.calls[0].arguments[1] as { signFileUrls: boolean })
      .signFileUrls,
    false
  )
})

describe("post cache", () => {
  test("stores fetched posts in Redis for the revalidation window", async () => {
    const { getPosts } = await loadPosts()

    const posts = await getPosts()

    assert.deepEqual(redis.values.get("notion:posts"), posts)
    assert.deepEqual(redis.setOptions.get("notion:posts"), { ex: ttlSeconds })
  })

  test("prefers Redis over every other source", async () => {
    const { getPosts } = await loadPosts()
    await getPosts()
    const fromRedis = [{ id: "from-redis" }]
    redis.values.set("notion:posts", fromRedis)

    assert.deepEqual(await getPosts(), fromRedis)
    assert.equal(notion.getPage.mock.callCount(), 1)
  })

  test("falls back to memory when Redis loses the value", async () => {
    const { getPosts } = await loadPosts()
    const posts = await getPosts()
    redis.values.delete("notion:posts")

    assert.deepEqual(await getPosts(), posts)
    assert.equal(notion.getPage.mock.callCount(), 1)
  })

  test("survives a Redis outage", async () => {
    const { getPosts } = await loadPosts()
    redis.failing = true

    assert.equal((await getPosts()).length, 1)
  })

  test("refetches after the memory and file caches expire", async () => {
    const { getPosts } = await loadPosts()
    mock.timers.enable({ apis: ["Date"], now: Date.now() })
    await getPosts()
    redis.values.delete("notion:posts")

    mock.timers.tick(ttlSeconds * 1000 + 1)
    await getPosts()

    assert.equal(notion.getPage.mock.callCount(), 2)
  })

  test("clearing the cache forces a fresh Notion request", async () => {
    const { clearPostsCache, getPosts } = await loadPosts()
    await getPosts()
    serveNotionPage(makeCollectionPage([makePostBlock("b")]))

    await clearPostsCache()
    const posts = await getPosts()

    assert.equal(redis.values.get("notion:posts"), posts)
    assert.equal(posts[0].id, "b")
    assert.equal(notion.getPage.mock.callCount(), 2)
  })
})
