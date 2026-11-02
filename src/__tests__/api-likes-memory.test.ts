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
  const slug = "post"
  const body = { slug, nextLiked: true }

  await call({ method: "POST", body })
  await call({ method: "POST", body })
  const removed = await call({
    method: "POST",
    body: { ...body, nextLiked: false },
  })
  const read = await call({ query: { slug } })

  assert.equal(removed.body.likes, 1)
  assert.equal(read.body.likes, 1)
})

test("does not go below zero in memory", async () => {
  const res = await call({
    method: "POST",
    body: { slug: "empty", nextLiked: false },
  })

  assert.equal(res.body.likes, 0)
})

test("refuses to accept likes in production without KV", async () => {
  env.NODE_ENV = "production"

  const res = await call({
    method: "POST",
    body: { slug: "post", nextLiked: true },
  })

  assert.equal(res.statusCode, 503)
})
