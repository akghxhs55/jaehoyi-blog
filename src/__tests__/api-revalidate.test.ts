import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, test } from "node:test"

import { createRequest, createResponse } from "./helpers/api"
import { mockModule } from "./helpers/mockModule"
import { makePost } from "./helpers/posts"

const secret = "test-secret"
const state = {
  clearedPosts: 0,
  clearedRecordMaps: [] as string[],
  posts: [] as ReturnType<typeof makePost>[],
}

mockModule("src/apis/index.ts", {
  clearPostsCache: async () => {
    state.clearedPosts += 1
  },
  clearRecordMapCache: async (id: string) => {
    state.clearedRecordMaps.push(id)
  },
  getPosts: async () => state.posts,
})

const call = async (
  query: Record<string, string>,
  revalidate?: Parameters<typeof createResponse>[0]
) => {
  const { default: handler } = await import("../pages/api/revalidate")
  const res = createResponse(revalidate)
  await handler(createRequest({ query }), res)
  return res
}

beforeEach(() => {
  process.env.TOKEN_FOR_REVALIDATE = secret
  state.clearedPosts = 0
  state.clearedRecordMaps = []
  state.posts = [
    makePost({
      id: "public",
      slug: "public",
      tags: ["🏗️ Dev"],
      category: ["Tech"],
    }),
    makePost({ id: "detail", slug: "한글 글", status: ["PublicOnDetail"] }),
    makePost({ id: "about", slug: "about", type: ["Page"] }),
    makePost({ id: "draft", slug: "draft", status: ["Private"] }),
  ]
})

afterEach(() => {
  delete process.env.TOKEN_FOR_REVALIDATE
})

describe("authorization", () => {
  test("rejects a wrong secret", async () => {
    const res = await call({ secret: "wrong" })

    assert.equal(res.statusCode, 401)
    assert.deepEqual(res.revalidated, [])
  })

  test("rejects every request when no token is configured", async () => {
    delete process.env.TOKEN_FOR_REVALIDATE

    assert.equal((await call({})).statusCode, 401)
    assert.equal((await call({ secret: "undefined" })).statusCode, 401)
  })
})

describe("full revalidation", () => {
  test("clears the post list before rebuilding", async () => {
    await call({ secret })

    assert.equal(state.clearedPosts, 1)
  })

  test("covers list pages and every public document", async () => {
    const res = await call({ secret })
    const dev = encodeURIComponent("🏗️ Dev")

    assert.deepEqual(
      [...res.revalidated].sort(),
      [
        "/",
        "/about",
        `/${encodeURIComponent("한글 글")}`,
        "/category/Tech",
        "/category/Tech/page/1",
        "/feed.xml",
        "/page/1",
        "/public",
        "/sitemap.xml",
        `/tag/${dev}`,
        `/tag/${dev}/page/1`,
      ].sort()
    )
    assert.deepEqual(res.body, { revalidated: true })
  })

  test("does not expose private posts", async () => {
    const res = await call({ secret })

    assert.equal(res.revalidated.includes("/draft"), false)
  })

  test("clears the cached content of every public document", async () => {
    await call({ secret })

    assert.deepEqual(state.clearedRecordMaps.sort(), [
      "about",
      "detail",
      "public",
    ])
  })

  test("creates one list page per postsPerPage posts", async () => {
    state.posts = Array.from({ length: 11 }, () =>
      makePost({ tags: ["tag"], category: ["cat"] })
    )

    const res = await call({ secret })

    for (const page of ["/page/3", "/tag/tag/page/3", "/category/cat/page/3"]) {
      assert.ok(res.revalidated.includes(page), page)
    }
    assert.equal(res.revalidated.includes("/page/4"), false)
  })

  test("still rebuilds the home page without posts", async () => {
    state.posts = []

    const res = await call({ secret })

    assert.deepEqual(
      [...res.revalidated].sort(),
      ["/", "/feed.xml", "/page/1", "/sitemap.xml"]
    )
  })

  test("limits concurrent regenerations", async () => {
    state.posts = Array.from({ length: 20 }, () => makePost())

    const res = await call({ secret })

    assert.ok(res.maxConcurrentRevalidations <= 5)
    assert.ok(res.maxConcurrentRevalidations > 1)
  })

  test("reports a failed regeneration", async (t) => {
    t.mock.method(console, "error", () => undefined)

    const res = await call({ secret }, async () => {
      throw new Error("regeneration failed")
    })

    assert.equal(res.statusCode, 500)
  })
})

describe("single path revalidation", () => {
  test("revalidates only the requested path", async () => {
    const res = await call({ secret, path: "public" })

    assert.deepEqual(res.revalidated, ["/public"])
    assert.deepEqual(state.clearedRecordMaps, ["public"])
  })

  test("accepts a leading slash", async () => {
    const res = await call({ secret, path: "/about" })

    assert.deepEqual(res.revalidated, ["/about"])
  })

  test("clears content of posts hidden from the feed", async () => {
    await call({ secret, path: "한글 글" })

    assert.deepEqual(state.clearedRecordMaps, ["detail"])
  })

  test("does not clear content for non-post paths", async () => {
    const res = await call({ secret, path: "/tag/x" })

    assert.deepEqual(res.revalidated, ["/tag/x"])
    assert.deepEqual(state.clearedRecordMaps, [])
  })
})
