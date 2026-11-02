import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import handler from "../pages/api/likes"
import { createRequest, createResponse } from "./helpers/api"

const env = process.env as Record<string, string | undefined>
const originalNodeEnv = env.NODE_ENV

const call = async (options: Parameters<typeof createRequest>[0]) => {
  const res = createResponse()
  await handler(createRequest(options), res)
  return res
}

afterEach(() => {
  env.NODE_ENV = originalNodeEnv
})

test("keeps likes in memory for local development", async () => {
  const slug = "client-decides"
  const body = { slug, nextLiked: true, clientDecides: true }

  await call({ method: "POST", body })
  await call({ method: "POST", body })
  const removed = await call({
    method: "POST",
    body: { ...body, nextLiked: false },
  })
  const read = await call({ query: { slug, lite: "1" } })

  assert.equal(removed.body.likes, 1)
  assert.equal(read.body.likes, 1)
})

test("toggles per visitor in memory", async () => {
  const request = {
    method: "POST",
    body: { slug: "toggle" },
    cookies: { lid: "visitor" },
  }

  const liked = await call(request)
  const read = await call({
    query: { slug: "toggle" },
    cookies: { lid: "visitor" },
  })
  const unliked = await call(request)

  assert.deepEqual(liked.body, { slug: "toggle", likes: 1, liked: true })
  assert.equal(read.body.liked, true)
  assert.deepEqual(unliked.body, { slug: "toggle", likes: 0, liked: false })
})

test("does not go below zero in memory", async () => {
  const res = await call({
    method: "POST",
    body: { slug: "empty", nextLiked: false, clientDecides: true },
  })

  assert.equal(res.body.likes, 0)
})

test("refuses to accept likes in production without KV", async () => {
  env.NODE_ENV = "production"

  const res = await call({
    method: "POST",
    body: { slug: "post", nextLiked: true, clientDecides: true },
  })

  assert.equal(res.statusCode, 503)
})
