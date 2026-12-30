import assert from "node:assert/strict"
import { test } from "node:test"

import nextConfig from "../../next.config"

test("does not redirect tag or category queries", async () => {
  const redirects = await nextConfig.redirects()
  const keys = redirects.flatMap((redirect: { has?: { key: string }[] }) =>
    (redirect.has || []).map((condition) => condition.key)
  )

  // Next.js answers 500 for repeated or non-ASCII values in these redirects.
  assert.deepEqual(keys, ["page"])
})

test("sends security headers on every route", async () => {
  const [rule] = await nextConfig.headers()

  assert.equal(rule.source, "/(.*)")
  assert.deepEqual(
    rule.headers.map((header: { key: string }) => header.key),
    [
      "Content-Security-Policy",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "X-Frame-Options",
      "Permissions-Policy",
    ]
  )
})
