import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { createRequest, createResponse } from "./helpers/api"
import { installFakeRedis } from "./helpers/fakeRedis"

const redis = installFakeRedis()

const call = async (options: Parameters<typeof createRequest>[0]) => {
  const { default: handler } = await import("../pages/api/comments")
  const res = createResponse()
  await handler(createRequest(options), res)
  return res
}

const post = (body: unknown, headers?: Record<string, string>) =>
  call({ method: "POST", body, headers })

beforeEach(() => redis.reset())

describe("GET /api/comments", () => {
  test("requires a slug", async () => {
    assert.equal((await call({})).statusCode, 400)
  })

  test("is cached by the CDN to limit KV reads", async () => {
    const res = await call({ query: { slug: "post" } })

    assert.match(res.headers["cache-control"], /public, s-maxage=300/)
  })

  test("returns comments newest first", async () => {
    redis.lists.set("comments:post", [
      { id: "old", date: 1, author: "a", content: "first" },
      { id: "new", date: 2, author: "b", content: "second" },
    ])

    const res = await call({ query: { slug: "post" } })

    assert.deepEqual(
      res.body.map((comment: { id: string }) => comment.id),
      ["new", "old"]
    )
  })

  test("sanitizes authors deserialized by Redis", async () => {
    redis.lists.set("comments:post", [
      { id: "1", date: 1, author: "<script>x()</script>evil", content: "c" },
    ])

    const res = await call({ query: { slug: "post" } })

    assert.equal(res.body[0].author, "evil")
  })

  test("sanitizes authors stored as JSON strings", async () => {
    redis.lists.set("comments:post", [
      JSON.stringify({ id: "1", date: 1, author: "<b>bold</b>", content: "c" }),
    ])

    const res = await call({ query: { slug: "post" } })

    assert.equal(res.body[0].author, "bold")
  })

  test("skips unreadable entries", async () => {
    redis.lists.set("comments:post", [
      "not json",
      null,
      1,
      { id: "ok", date: 1, author: "a", content: "c" },
    ])

    const res = await call({ query: { slug: "post" } })

    assert.equal(res.body.length, 1)
    assert.equal(res.body[0].id, "ok")
  })

  test("returns an uncached empty list when Redis fails", async (t) => {
    t.mock.method(console, "error", () => undefined)
    redis.failing = true

    const res = await call({ query: { slug: "post" } })

    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.body, [])
    assert.equal(res.headers["cache-control"], "no-store")
  })
})

describe("POST /api/comments", () => {
  test("requires a slug and content", async () => {
    assert.equal((await post({ slug: "post" })).statusCode, 400)
    assert.equal((await post({ content: "hello" })).statusCode, 400)
    assert.equal((await post({ slug: 1, content: "hello" })).statusCode, 400)
  })

  test("rejects content made of whitespace", async () => {
    const res = await post({ slug: "post", content: "  \n " })

    assert.equal(res.statusCode, 400)
  })

  test("rejects a slug that is too long", async () => {
    const res = await post({ slug: "s".repeat(257), content: "hello" })

    assert.equal(res.statusCode, 400)
  })

  test("is never cached", async () => {
    const res = await post({ slug: "post", content: "hello" })

    assert.match(res.headers["cache-control"], /no-store/)
  })

  test("stores and returns the new comment", async () => {
    const res = await post({ slug: "post", author: "Jaeho", content: "hello" })
    const [stored] = redis.lists.get("comments:post") as string[]

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.author, "Jaeho")
    assert.equal(res.body.content, "hello")
    assert.equal(typeof res.body.id, "string")
    assert.equal(typeof res.body.date, "number")
    assert.deepEqual(JSON.parse(stored), res.body)
  })

  test("uses Anonymous when no author is given", async () => {
    const res = await post({ slug: "post", content: "hello" })

    assert.equal(res.body.author, "Anonymous")
  })

  test("removes markup from the author and limits its length", async () => {
    const res = await post({
      slug: "post",
      author: `<img src=x onerror=alert(1)>${"a".repeat(100)}`,
      content: "hello",
    })

    assert.equal(res.body.author, "a".repeat(50))
  })

  test("keeps content as plain text and limits its length", async () => {
    const res = await post({
      slug: "post",
      content: `a < b ${"c".repeat(2000)}`,
    })

    assert.ok(res.body.content.startsWith("a < b "))
    assert.equal(res.body.content.length, 1000)
  })

  test("rejects an automated form submission before using storage", async () => {
    const result = await post({ slug: "post", content: "hello", website: "spam" })
    assert.equal(result.statusCode, 400)
    assert.deepEqual(redis.calls, [])
  })

  test("ignores forwarded addresses outside Vercel", async () => {
    const body = { slug: "post", content: "hello" }
    await post(body, { "x-forwarded-for": "1.1.1.1" })
    assert.equal((await post(body, { "x-forwarded-for": "2.2.2.2" })).statusCode, 429)
  })

  test("limits each address to one comment a minute", async (t) => {
    process.env.VERCEL = "1"
    t.after(() => { delete process.env.VERCEL })
    const headers = { "x-forwarded-for": "1.1.1.1" }
    const body = { slug: "post", content: "hello" }

    const first = await post(body, headers)
    const second = await post(body, headers)
    const other = await post(body, { "x-forwarded-for": "2.2.2.2" })

    assert.equal(first.statusCode, 200)
    assert.equal(second.statusCode, 429)
    assert.equal(other.statusCode, 200)
    assert.deepEqual(redis.setOptions.get("rate_limit:1.1.1.1"), {
      ex: 60,
      nx: true,
    })
    assert.equal(redis.lists.get("comments:post")?.length, 2)
  })

  test("limits by the client address of a forwarded chain", async (t) => {
    process.env.VERCEL = "1"
    t.after(() => { delete process.env.VERCEL })
    const body = { slug: "post", content: "hello" }

    await post(body, { "x-forwarded-for": "1.1.1.1, 10.0.0.1" })
    const second = await post(body, { "x-forwarded-for": "1.1.1.1, 10.0.0.2" })

    assert.equal(second.statusCode, 429)
  })

  test("reports a storage failure", async () => {
    redis.failing = true

    const res = await post({ slug: "post", content: "hello" })

    assert.equal(res.statusCode, 500)
  })
})

test("rejects other methods", async () => {
  assert.equal((await call({ method: "PUT" })).statusCode, 405)
})
