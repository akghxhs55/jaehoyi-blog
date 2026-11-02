import assert from "node:assert/strict"
import { beforeEach, describe, mock, test } from "node:test"

import { createRequest, createResponse } from "./helpers/api"
import { mockModule } from "./helpers/mockModule"

const pageId = "3bd9567b-c6b8-808f-875e-e9d25d44b4b6"
const blockId = "4bd9567b-c6b8-808f-875e-e9d25d44b4b6"
const source = "attachment:87a5843b-d464-44ab-aa1f-0d8e2453338e:image.png"
const signedUrl = "https://file.notion.so/image.png"

const notion = {
  getPage: mock.fn(async (): Promise<unknown> => ({ signed_urls: {} })),
  getSignedFileUrls: mock.fn(
    async (): Promise<unknown> => ({ signedUrls: [] })
  ),
}

mockModule("notion-client", {
  NotionAPI: class {
    getPage = notion.getPage
    getSignedFileUrls = notion.getSignedFileUrls
  },
})

const call = async (query: Record<string, string>, method = "GET") => {
  const { default: handler } = await import("../pages/api/notion-image")
  const res = createResponse()
  await handler(createRequest({ method, query }), res)
  return res
}

const serveImage = (t: { mock: typeof mock }, response: Response) =>
  t.mock.method(globalThis, "fetch", async () => response)

beforeEach(() => {
  notion.getPage.mock.resetCalls()
  notion.getSignedFileUrls.mock.resetCalls()
  notion.getPage.mock.mockImplementation(async () => ({ signed_urls: {} }))
  notion.getSignedFileUrls.mock.mockImplementation(async () => ({
    signedUrls: [],
  }))
})

describe("request validation", () => {
  test("allows only GET", async () => {
    const res = await call({ pageId, blockId }, "POST")

    assert.equal(res.statusCode, 405)
    assert.equal(res.headers.allow, "GET")
  })

  for (const [name, query] of [
    ["a missing page ID", { blockId }],
    ["a missing block ID", { pageId }],
    ["a malformed page ID", { pageId: "../secret", blockId }],
    ["a malformed block ID", { pageId, blockId: "abc" }],
  ] as const) {
    test(`rejects ${name}`, async () => {
      assert.equal((await call(query as Record<string, string>)).statusCode, 400)
    })
  }

  for (const [name, query] of [
    ["a signed URL on another host", { signedUrl: "https://evil.test/a.png" }],
    ["an insecure signed URL", { signedUrl: "http://file.notion.so/a.png" }],
    ["a source that is not an attachment", { source: "https://evil.test/a" }],
    ["an unknown optimize value", { optimize: "2" }],
  ] as const) {
    test(`rejects ${name}`, async () => {
      const res = await call({ pageId, blockId, ...query })

      assert.equal(res.statusCode, 400)
    })
  }
})

describe("image resolution", () => {
  test("redirects to a valid signed URL with bounded caching", async () => {
    const res = await call({ pageId, blockId, signedUrl })

    assert.equal(res.statusCode, 307)
    assert.equal(res.redirectedTo, signedUrl)
    assert.match(res.headers["cache-control"], /^public, max-age=60, s-maxage=/)
    assert.equal(notion.getPage.mock.callCount(), 0)
  })

  test("signs an attachment source", async () => {
    notion.getSignedFileUrls.mock.mockImplementation(async () => ({
      signedUrls: [signedUrl],
    }))

    const res = await call({ pageId, blockId, source })

    assert.equal(res.statusCode, 307)
    assert.equal(res.redirectedTo, signedUrl)
  })

  test("looks up the block in the page when nothing else is given", async () => {
    notion.getPage.mock.mockImplementation(async () => ({
      signed_urls: { [blockId]: signedUrl },
    }))

    const res = await call({ pageId, blockId })

    assert.equal(res.redirectedTo, signedUrl)
  })

  test("returns 404 for an unknown block", async () => {
    const unknownBlock = "5bd9567b-c6b8-808f-875e-e9d25d44b4b6"

    const res = await call({ pageId, blockId: unknownBlock })

    assert.equal(res.statusCode, 404)
  })

  test("returns 404 when Notion resolves to a foreign host", async () => {
    const foreignBlock = "6bd9567b-c6b8-808f-875e-e9d25d44b4b6"
    const foreignPage = "7bd9567b-c6b8-808f-875e-e9d25d44b4b6"
    notion.getPage.mock.mockImplementation(async () => ({
      signed_urls: { [foreignBlock]: "https://evil.test/a.png" },
    }))

    const res = await call({ pageId: foreignPage, blockId: foreignBlock })

    assert.equal(res.statusCode, 404)
  })

  test("returns 502 when Notion fails", async () => {
    notion.getPage.mock.mockImplementation(async () => {
      throw new Error("notion down")
    })

    const res = await call({
      pageId: "8bd9567b-c6b8-808f-875e-e9d25d44b4b6",
      blockId,
    })

    assert.equal(res.statusCode, 502)
  })
})

describe("optimizer source mode", () => {
  test("serves the image bytes directly", async (t) => {
    serveImage(
      t,
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "Content-Type": "image/png" },
      })
    )

    const res = await call({ pageId, blockId, signedUrl, optimize: "1" })

    assert.equal(res.statusCode, 200)
    assert.equal(res.headers["content-type"], "image/png")
    assert.equal(res.headers["content-length"], 3)
    assert.deepEqual([...res.body], [1, 2, 3])
  })

  test("returns 502 for a response that is not an image", async (t) => {
    serveImage(
      t,
      new Response("<html>", { headers: { "Content-Type": "text/html" } })
    )

    const res = await call({ pageId, blockId, signedUrl, optimize: "1" })

    assert.equal(res.statusCode, 502)
  })

  test("returns 502 for an oversized image", async (t) => {
    serveImage(
      t,
      new Response(new Uint8Array(1), {
        headers: {
          "Content-Type": "image/png",
          "Content-Length": String(16 * 1024 * 1024),
        },
      })
    )

    const res = await call({ pageId, blockId, signedUrl, optimize: "1" })

    assert.equal(res.statusCode, 502)
  })
})
