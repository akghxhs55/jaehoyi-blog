import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { createRequest, createResponse } from "./helpers/api"
import { installFakeRedis } from "./helpers/fakeRedis"

const redis = installFakeRedis()

const call = async (options: Parameters<typeof createRequest>[0]) => {
  const { default: handler } = await import("../pages/api/likes")
  const res = createResponse()
  await handler(createRequest(options), res)
  return res
}

const post = (body: unknown) => call({ method: "POST", body })

beforeEach(() => redis.reset())

describe("GET /api/likes", () => {
  test("requires a slug", async () => {
    assert.equal((await call({})).statusCode, 400)
  })

  test("never lets a response be cached", async () => {
    const res = await call({ query: { slug: "post" } })

    assert.equal(res.headers["cache-control"], "no-store")
  })

  test("returns the count of a post with one KV command", async () => {
    redis.values.set("likes:count:post", 3)

    const res = await call({ query: { slug: "post" } })

    assert.deepEqual(res.body, { slug: "post", likes: 3 })
    assert.deepEqual(redis.calls, ["mget"])
    assert.equal(res.headers["set-cookie"], undefined)
  })

  test("keeps a comma inside a single slug", async () => {
    const res = await call({ query: { slug: "a,b" } })

    assert.deepEqual(res.body, { slug: "a,b", likes: 0 })
  })

  test("returns a count per slug for several posts", async () => {
    redis.values.set("likes:count:a", 1)

    const res = await call({ query: { slugs: "a, b ,," } })

    assert.deepEqual(res.body, { counts: { a: 1, b: 0 } })
    assert.deepEqual(redis.calls, ["mget"])
  })

  test("returns counts for a list of one", async () => {
    redis.values.set("likes:count:a", 2)

    const res = await call({ query: { slugs: "a" } })

    assert.deepEqual(res.body, { counts: { a: 2 } })
  })

  test("accepts repeated slug parameters", async () => {
    const res = await call({ query: { slug: ["a", "b"] } })

    assert.deepEqual(res.body, { counts: { a: 0, b: 0 } })
  })

  test("limits how many slugs are read at once", async () => {
    const slugs = Array.from({ length: 80 }, (_, index) => `s${index}`)

    const res = await call({ query: { slugs: slugs.join(",") } })

    assert.equal(Object.keys(res.body.counts).length, 50)
  })

  test("reports zero when Redis is unavailable", async () => {
    redis.failing = true

    const res = await call({ query: { slug: "post" } })

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.likes, 0)
  })
})

describe("POST /api/likes", () => {
  test("requires a slug and a decision", async () => {
    assert.equal((await post({})).statusCode, 400)
    assert.equal((await post({ slug: 1, nextLiked: true })).statusCode, 400)
    assert.equal((await post({ slug: "post" })).statusCode, 400)
    assert.equal(
      (await post({ slug: "s".repeat(257), nextLiked: true })).statusCode,
      400
    )
  })

  test("adds a like", async () => {
    const res = await post({ slug: "post", nextLiked: true })

    assert.deepEqual(res.body, { slug: "post", likes: 1, liked: true })
    assert.deepEqual(redis.calls, ["set", "incr", "incr"])
  })

  test("limits writes across posts for one address", async () => {
    for (let i = 0; i < 30; i++) {
      assert.equal((await post({slug: "one", nextLiked:true})).statusCode, 200)
    }
    const denied = await post({slug: "other", nextLiked:true})
    assert.equal(denied.statusCode, 429)
    assert.equal(denied.headers["retry-after"], "60")
    assert.equal(redis.values.has("likes:count:other"), false)
  })

  test("removes a like", async () => {
    redis.values.set("likes:count:post", 2)

    const res = await post({ slug: "post", nextLiked: false })

    assert.deepEqual(res.body, { slug: "post", likes: 1, liked: false })
  })

  test("never stores a negative count", async () => {
    const res = await post({ slug: "post", nextLiked: false })

    assert.equal(res.body.likes, 0)
    assert.equal(redis.values.get("likes:count:post"), 0)
  })

  test("reports a Redis failure", async () => {
    redis.failing = true

    const res = await post({ slug: "post", nextLiked: true })

    assert.equal(res.statusCode, 500)
  })
})

test("rejects other methods", async () => {
  const res = await call({ method: "DELETE" })

  assert.equal(res.statusCode, 405)
  assert.equal(res.headers.allow, "GET, POST")
})
