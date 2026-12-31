import assert from "node:assert/strict"
import { test } from "node:test"
import sharp from "sharp"
import { installFakeRedis } from "./helpers/fakeRedis"
import { makeRecordMap } from "./helpers/notionRecordMap"
import { makePost } from "./helpers/posts"

const redis = installFakeRedis()
const source = "attachment:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa:preview.png"

function article(file: string) {
  return makeRecordMap(
    ["first", "second"].map((id) => ({
      id,
      type: "image",
      properties: { source: [[file]] },
      format: { block_aspect_ratio: 0.5 },
    })),
    "nested",
    {
      signed_urls: {
        first: "https://file.notion.so/first",
        second: "https://file.notion.so/second",
      },
    }
  )
}

test("generates one tiny preview per attachment and shares it with feed thumbnails", async (t) => {
  const { articlePreviews, previewKey, withThumbnails } =
    await import("../apis/notion-client/imagePreviews")
  const png = await sharp({
    create: { width: 80, height: 40, channels: 3, background: "blue" },
  })
    .png()
    .toBuffer()
  const fetchImage = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(new Uint8Array(png), {
        headers: { "content-type": "image/png" },
      })
  )
  const previews = Object.values(await articlePreviews("page", article(source)))
  assert.equal(previews.length, 2)
  assert.equal(fetchImage.mock.callCount(), 1)
  const value = previews[0].dataURIBase64
  assert.match(value, /^data:image\/webp;base64,/)
  assert.equal(previews[1].dataURIBase64, value)
  const { width, height } = await sharp(
    Buffer.from(value.split(",")[1], "base64")
  ).metadata()
  assert.deepEqual([width, height], [32, 16])
  assert.equal(redis.values.get(previewKey(source)), value)
  const slice = {
    posts: [
      makePost({
        thumbnail: "https://www.notion.so/image/" + encodeURIComponent(source),
      }),
    ],
    currentPage: 1,
    totalPages: 1,
    count: 1,
  }
  assert.equal((await withThumbnails(slice, true)).posts[0].blurDataURL, value)
  redis.reset()
  await articlePreviews("page", article(source))
  assert.equal(fetchImage.mock.callCount(), 1)
  assert.equal(redis.values.get(previewKey(source)), value)
  await articlePreviews("page", article(source.replace("aaaa:", "aaab:")))
  assert.equal(fetchImage.mock.callCount(), 2)
})

test("keeps image dimensions and does not cache failed previews", async (t) => {
  const { articlePreviews } =
    await import("../apis/notion-client/imagePreviews")
  redis.reset()
  const fetchImage = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("error", { status: 503 })
  )
  const previews = await articlePreviews("page", article(source + "-broken"))
  assert.equal(fetchImage.mock.callCount(), 1)
  assert.equal(redis.values.size, 0)
  assert.equal(Object.values(previews)[0].dataURIBase64, "")
  assert.equal(Object.values(previews)[0].originalHeight, 500)
})
