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

const post = (body: unknown, cookies?: Record<string, string>) =>
  call({ method: "POST", body, cookies })

beforeEach(() => redis.reset())

describe("GET /api/likes", () => {
  test("requires a slug", async () => {
    const res = await call({})

    assert.equal(res.statusCode, 400)
  })

  test("never lets a response be cached", async () => {
    const res = await call({ query: { slug: "post" } })

    assert.equal(res.headers["cache-control"], "no-store")
  })

  test("returns the count and whether the visitor liked the post", async () => {
    redis.values.set("likes:count:post", 3)
    redis.sets.set("likes:users:post", new Set(["visitor"]))

    const res = await call({
      query: { slug: "post" },
      cookies: { lid: "visitor" },
    })

    assert.deepEqual(res.body, { slug: "post", likes: 3, liked: true })
  })

  test("assigns a visitor cookie on first visit", async () => {
    const res = await call({ query: { slug: "post" } })

    assert.match(String(res.headers["set-cookie"]), /lid=.*HttpOnly/i)
  })

  test("lite mode skips the membership lookup", async () => {
    redis.values.set("likes:count:post", 2)

    const res = await call({ query: { slug: "post", lite: "1" } })

    assert.deepEqual(res.body, { slug: "post", likes: 2, liked: false })
    assert.deepEqual(redis.calls, ["get"])
    assert.equal(res.headers["set-cookie"], undefined)
  })

  test("returns a count per slug for several posts", async () => {
    redis.values.set("likes:count:a", 1)

    const res = await call({ query: { slugs: "a, b ,," } })

    assert.deepEqual(res.body, { counts: { a: 1, b: 0 } })
  })

  test("accepts repeated slug parameters", async () => {
    const res = await call({ query: { slug: ["a", "b"] } })

    assert.deepEqual(res.body, { counts: { a: 0, b: 0 } })
  })

  test("reports zero when Redis is unavailable", async () => {
    redis.failing = true

    const res = await call({ query: { slug: "post", lite: "true" } })

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.likes, 0)
  })
})

describe("POST /api/likes", () => {
  test("requires a slug", async () => {
    assert.equal((await post({})).statusCode, 400)
    assert.equal((await post({ slug: 1 })).statusCode, 400)
  })

  test("adds a like decided by the client", async () => {
    const res = await post({ slug: "post", nextLiked: true, clientDecides: true })

    assert.deepEqual(res.body, { slug: "post", likes: 1, liked: true })
    assert.deepEqual(redis.calls, ["incr"])
  })

  test("removes a like decided by the client", async () => {
    redis.values.set("likes:count:post", 2)

    const res = await post({ slug: "post", nextLiked: false, clientDecides: true })

    assert.deepEqual(res.body, { slug: "post", likes: 1, liked: false })
  })

  test("never stores a negative count", async () => {
    const res = await post({ slug: "post", nextLiked: false, clientDecides: true })

    assert.equal(res.body.likes, 0)
    assert.equal(redis.values.get("likes:count:post"), 0)
  })

  test("toggles on the server without a client decision", async () => {
    const cookies = { lid: "visitor" }

    const first = await post({ slug: "post" }, cookies)
    const second = await post({ slug: "post" }, cookies)

    assert.deepEqual(first.body, { slug: "post", likes: 1, liked: true })
    assert.deepEqual(second.body, { slug: "post", likes: 0, liked: false })
  })

  test("counts different visitors separately", async () => {
    await post({ slug: "post" }, { lid: "a" })
    const res = await post({ slug: "post" }, { lid: "b" })

    assert.equal(res.body.likes, 2)
  })

  test("reports a Redis failure", async () => {
    redis.failing = true

    const res = await post({ slug: "post", nextLiked: true, clientDecides: true })

    assert.equal(res.statusCode, 500)
  })
})

test("rejects other methods", async () => {
  assert.equal((await call({ method: "DELETE" })).statusCode, 405)
})
