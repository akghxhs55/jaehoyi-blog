import assert from "node:assert/strict"
import { test } from "node:test"

import { kvDel, kvGet, kvSet } from "../libs/cache/kv"

test("KV cache is a no-op when Redis is not configured", async () => {
  // A URL alone is not enough to connect.
  process.env.KV_REST_API_URL = "https://redis.test"

  assert.equal(await kvGet("key"), null)
  assert.equal(await kvSet("key", 1), false)
  assert.equal(await kvDel("key"), false)
})
