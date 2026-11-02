import assert from "node:assert/strict"
import { test } from "node:test"

import handler from "../pages/api/comments"
import { createRequest, createResponse } from "./helpers/api"

const call = async (options: Parameters<typeof createRequest>[0]) => {
  const res = createResponse()
  await handler(createRequest(options), res)
  return res
}

test("keeps comments in memory for local development", async () => {
  const body = { slug: "post", content: "hello" }

  await call({ method: "POST", body })
  const second = await call({ method: "POST", body })
  const read = await call({ query: { slug: "post" } })

  assert.equal(second.statusCode, 200)
  assert.equal(read.body.length, 2)
  assert.equal(read.body[0].content, "hello")
})
