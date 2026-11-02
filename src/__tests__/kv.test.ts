import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { installFakeRedis } from "./helpers/fakeRedis"

const redis = installFakeRedis()
const loadKv = () => import("../libs/cache/kv")

beforeEach(() => redis.reset())

describe("KV cache with Redis configured", () => {
  test("stores and reads values with an expiration", async () => {
    const { kvGet, kvSet } = await loadKv()

    assert.equal(await kvSet("key", { a: 1 }, 60), true)
    assert.deepEqual(await kvGet("key"), { a: 1 })
    assert.deepEqual(redis.setOptions.get("key"), { ex: 60 })
  })

  test("omits the expiration when none is given", async () => {
    const { kvSet } = await loadKv()

    await kvSet("key", 1)

    assert.equal(redis.setOptions.get("key"), undefined)
  })

  test("deletes keys", async () => {
    const { kvDel, kvGet, kvSet } = await loadKv()

    await kvSet("key", 1)

    assert.equal(await kvDel("key"), true)
    assert.equal(await kvGet("key"), null)
  })

  test("skips Redis when there is nothing to delete", async () => {
    const { kvDel } = await loadKv()

    assert.equal(await kvDel(), false)
    assert.deepEqual(redis.calls, [])
  })

  test("treats Redis failures as cache misses", async () => {
    const { kvDel, kvGet, kvSet } = await loadKv()
    redis.failing = true

    assert.equal(await kvGet("key"), null)
    assert.equal(await kvSet("key", 1), false)
    assert.equal(await kvDel("key"), false)
  })
})
