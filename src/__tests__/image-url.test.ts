import assert from "node:assert/strict"
import { describe, test } from "node:test"
import type { Block } from "notion-types"
import { defaultMapImageUrl } from "notion-utils"

import { customMapImageUrl } from "../libs/utils/notion/customMapImageUrl"
import {
  createNotionImageUrlMapper,
  getImagePreviews,
  getNotionThumbnailUrl,
} from "../libs/utils/notion/notionImageUrl"
import { BLOCK_SHAPES, makeRecordMap } from "./helpers/notionRecordMap"

const block = (overrides: Partial<Block> = {}) =>
  ({ id: "block-1", parent_table: "collection", ...overrides }) as Block

const source = "attachment:87a5843b-d464-44ab-aa1f-0d8e2453338e:image.png"
const attachmentImageUrl = `https://www.notion.so/image/${encodeURIComponent(source)}?table=block&id=x&cache=v2`

describe("customMapImageUrl", () => {
  test("rejects an empty URL", () => {
    assert.throws(() => customMapImageUrl("", block()), /can't be empty/)
  })

  test("keeps data and Unsplash URLs", () => {
    for (const url of [
      "data:image/png;base64,AAAA",
      "https://images.unsplash.com/photo?w=100",
    ]) {
      assert.equal(customMapImageUrl(url, block()), url)
    }
  })

  test("proxies other URLs through the Notion image service", () => {
    const url = new URL(customMapImageUrl(source, block()))

    assert.equal(url.origin, "https://www.notion.so")
    assert.equal(url.pathname, `/image/${encodeURIComponent(source)}`)
    assert.equal(url.searchParams.get("id"), "block-1")
    assert.equal(url.searchParams.get("cache"), "v2")
  })

  test("uses the block table for collection, team and space parents", () => {
    for (const parent_table of ["collection", "team", "space"]) {
      const url = new URL(
        customMapImageUrl(source, block({ parent_table } as Partial<Block>))
      )

      assert.equal(url.searchParams.get("table"), "block")
    }
  })

  test("removes the signature of a signed S3 URL", () => {
    const signed =
      "https://s3.us-west-2.amazonaws.com/secure.notion-static.com/a.png" +
      "?X-Amz-Credential=c&X-Amz-Signature=s&X-Amz-Algorithm=a"

    const mapped = decodeURIComponent(customMapImageUrl(signed, block()))

    assert.equal(mapped.includes("X-Amz-Signature"), false)
  })

  test("resolves relative Notion image paths", () => {
    const url = new URL(customMapImageUrl("/images/page-cover/a.png", block()))

    assert.equal(url.hostname, "www.notion.so")
    assert.match(url.pathname, /^\/image\//)
  })
})

describe("getNotionThumbnailUrl", () => {
  test("keeps URLs that are not Notion attachments", () => {
    for (const url of [
      "https://images.unsplash.com/photo",
      "https://www.notion.so/image/https%3A%2F%2Fexample.com%2Fa.png",
    ]) {
      assert.equal(getNotionThumbnailUrl(url, "id"), url)
    }
  })

  test("routes attachments through the image API", () => {
    const url = new URL(
      getNotionThumbnailUrl(attachmentImageUrl, "page-1"),
      "https://blog.test"
    )

    assert.equal(url.pathname, "/api/notion-image")
    assert.equal(url.searchParams.get("pageId"), "page-1")
    assert.equal(url.searchParams.get("blockId"), "page-1")
    assert.equal(url.searchParams.get("source"), source)
    assert.equal(url.searchParams.has("optimize"), false)
  })

  test("requests the optimizer source for feed cards", () => {
    assert.match(
      getNotionThumbnailUrl(attachmentImageUrl, "id", { optimize: true }),
      /[?&]optimize=1/
    )
  })

  test("builds an absolute URL for social metadata", () => {
    assert.ok(
      getNotionThumbnailUrl(attachmentImageUrl, "id", {
        baseUrl: "https://blog.test",
      }).startsWith("https://blog.test/api/notion-image?")
    )
  })

  test("keeps a URL that cannot be decoded", () => {
    const url = "https://www.notion.so/image/attachment%3a%E0%A4%A"

    assert.equal(getNotionThumbnailUrl(url, "id"), url)
  })
})

describe("createNotionImageUrlMapper", () => {
  test("prefers the page's signed URL", () => {
    const signedUrl = "https://file.notion.so/image.png"
    const mapUrl = createNotionImageUrlMapper("page-1", {
      "block-1": signedUrl,
    })

    const url = new URL(mapUrl("https://example.com/a.png", block()) as string, "https://blog.test")

    assert.equal(url.pathname, "/api/notion-image")
    assert.equal(url.searchParams.get("pageId"), "page-1")
    assert.equal(url.searchParams.get("blockId"), "block-1")
    assert.equal(url.searchParams.get("signedUrl"), signedUrl)
    assert.equal(url.searchParams.has("source"), false)
  })

  test("passes attachment sources to the image API", () => {
    const mapUrl = createNotionImageUrlMapper("page-1")
    const url = new URL(mapUrl(source, block()) as string, "https://blog.test")

    assert.equal(url.searchParams.get("source"), source)
    assert.equal(url.searchParams.has("signedUrl"), false)
  })

  // react-notion-x replaces the URL with the signed one before calling the mapper.
  const imageBlock = (fileSource: string) =>
    block({ properties: { source: [[fileSource]] } } as Partial<Block>)
  const signedUrl = "https://file.notion.so/image.png"

  test("optimizes uploaded files by a URL that outlives their signature", () => {
    const mapUrl = createNotionImageUrlMapper("page-1", {
      "block-1": signedUrl,
    })
    const url = new URL(
      mapUrl(signedUrl, imageBlock(source)) as string,
      "https://blog.test"
    )

    assert.equal(url.searchParams.get("source"), source)
    assert.equal(url.searchParams.get("optimize"), "1")
    assert.equal(url.searchParams.has("signedUrl"), false)
  })

  test("leaves GIF and SVG uploads unoptimized", () => {
    const mapUrl = createNotionImageUrlMapper("page-1", {
      "block-1": signedUrl,
    })

    for (const extension of ["gif", "GIF", "svg"]) {
      const url = new URL(
        mapUrl(
          signedUrl,
          imageBlock(source.replace("png", extension))
        ) as string,
        "https://blog.test"
      )

      assert.equal(url.searchParams.has("optimize"), false)
      assert.equal(url.searchParams.get("signedUrl"), signedUrl)
    }
  })

  test("leaves other images to the default Notion mapping", () => {
    const mapUrl = createNotionImageUrlMapper("page-1", {})
    const url = "https://images.unsplash.com/photo"

    assert.equal(mapUrl(url, block()), url)
  })

  describe("bookmark blocks", () => {
    const cover = `https://www.notion.so/image/${encodeURIComponent(source)}?table=block&id=linked-page&cache=v2`
    const icon = "https://blog.test/apple-touch-icon.png"
    const bookmark = block({
      type: "bookmark",
      format: { bookmark_cover: cover, bookmark_icon: icon },
    } as Partial<Block>)

    test("keeps the linked page's id on a cover uploaded to Notion", () => {
      const mapUrl = createNotionImageUrlMapper("page-1")

      // react-notion-x calls the default mapper before the custom one.
      assert.equal(mapUrl(defaultMapImageUrl(cover, bookmark), bookmark), cover)
    })

    test("keeps a cover from another site", () => {
      const mapUrl = createNotionImageUrlMapper("page-1")
      const url = "https://example.com/og.png"
      const externalBookmark = block({
        type: "bookmark",
        format: { bookmark_cover: url, bookmark_icon: icon },
      } as Partial<Block>)

      assert.equal(mapUrl(url, externalBookmark), url)
    })

    test("leaves the icon to the default mapping", () => {
      assert.equal(createNotionImageUrlMapper("page-1")(icon, bookmark), icon)
    })
  })
})

describe("getImagePreviews", () => {
  const image = (id: string, format?: object) => ({
    id,
    type: "image",
    properties: { source: [[source]] },
    format,
  })

  for (const shape of BLOCK_SHAPES) {
    test(`sizes images of a ${shape} record map by their aspect ratio`, () => {
      const recordMap = makeRecordMap(
        [image("a", { block_aspect_ratio: 0.5625, block_height: 512 })],
        shape
      )
      const mapUrl = createNotionImageUrlMapper("page-1")
      const url = mapUrl(source, block({ id: "a" })) as string

      assert.deepEqual(getImagePreviews(recordMap, mapUrl), {
        [url]: { originalWidth: 1000, originalHeight: 563, dataURIBase64: "" },
      })
    })
  }

  test("skips other blocks and images without an aspect ratio", () => {
    const recordMap = makeRecordMap([
      { id: "page", type: "page" },
      image("a", { block_width: 300 }),
      image("b"),
    ])

    assert.deepEqual(
      getImagePreviews(recordMap, createNotionImageUrlMapper("page-1")),
      {}
    )
  })
})
