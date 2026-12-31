import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CONFIG } from "site.config"
import PostCard from "../routes/Feed/PostList/PostCard"
import Feed from "../routes/Feed"
import { getFeedSlice } from "../routes/Feed/feedSlice"
import {
  decodeHtmlAttribute,
  extractPostTitles,
  renderWithApp,
} from "./helpers/render"
import { makePost } from "./helpers/posts"

const pageSize = CONFIG.postsPerPage

// Titles are numbered from the newest post, so slices below read naturally.
const posts = Array.from({ length: pageSize * 2 + 1 }, (_, index) =>
  makePost({
    title: `Title ${index + 1}`,
    date: { start_date: `2026-01-${String(28 - index).padStart(2, "0")}` },
    tags: index === 0 ? ["🏗️ Dev"] : [],
    category: index === 0 ? ["Tech"] : [],
  })
)

const titles = (from: number, to: number) =>
  posts.slice(from, to).map((post) => post.title)

const renderFeed = (query: Parameters<typeof renderWithApp>[1] = {}) =>
  renderWithApp(
    <Feed
      {...getFeedSlice(posts, query)}
      categories={{ All: posts.length }}
      allTags={["🏗️ Dev"]}
    />
  )

describe("feed pagination", () => {
  test("shows the first page by default", () => {
    assert.deepEqual(extractPostTitles(renderFeed()), titles(0, pageSize))
  })

  test("shows the requested page", () => {
    assert.deepEqual(
      extractPostTitles(renderFeed({ page: "2" })),
      titles(pageSize, pageSize * 2)
    )
  })

  test("clamps a page past the end to the last page", () => {
    const html = renderFeed({ page: "99" })

    assert.deepEqual(
      extractPostTitles(html),
      titles(pageSize * 2, pageSize * 2 + 1)
    )
    assert.match(html, /Page 3 \/ 3/)
  })

  for (const page of ["abc", "0", "-3"]) {
    test(`treats page "${page}" as the first page`, () => {
      assert.deepEqual(
        extractPostTitles(renderFeed({ page })),
        titles(0, pageSize)
      )
    })
  }
})

describe("feed query parameters", () => {
  test("reverses the order", () => {
    assert.equal(
      extractPostTitles(renderFeed({ order: "asc" }))[0],
      `Title ${posts.length}`
    )
  })

  test("filters by the search query", () => {
    assert.deepEqual(extractPostTitles(renderFeed({ q: "title 11" })), [
      "Title 11",
    ])
  })

  test("searches categories and exposes normal tag links", () => {
    const html = renderFeed({ q: "TECH" })
    assert.deepEqual(extractPostTitles(html), ["Title 1"])
    assert.match(html, /href="\/tag\//)
  })

  test("filters by tag", () => {
    assert.deepEqual(extractPostTitles(renderFeed({ tag: "🏗️ Dev" })), [
      "Title 1",
    ])
  })

  test("filters by category", () => {
    assert.deepEqual(extractPostTitles(renderFeed({ category: "Tech" })), [
      "Title 1",
    ])
  })

  test("says so when nothing matches", () => {
    const html = renderFeed({ q: "no such post" })

    assert.deepEqual(extractPostTitles(html), [])
    assert.match(html, /No posts found/)
    assert.match(html, /Page 1 \/ 1/)
  })
})

describe("post cards", () => {
  test("link to the post and show its tags", () => {
    const html = renderWithApp(
      <PostCard data={makePost({ slug: "hello", tags: ["🎮 Game"] })} />
    )

    assert.match(html, /href="\/hello"/)
    assert.match(html, /🎮 Game/)
  })

  test("show the like count they are given", () => {
    const html = renderWithApp(<PostCard data={makePost()} likeCount={7} />)

    assert.match(html, /aria-label="likes"/)
    assert.match(html, /<span>7<\/span>/)
  })

  test("load Notion attachments through the image API", () => {
    const source = "attachment:87a5843b-d464-44ab-aa1f-0d8e2453338e:a.png"
    const thumbnail = `https://www.notion.so/image/${encodeURIComponent(source)}`
    const html = renderWithApp(
      <PostCard data={makePost({ id: "page-1", thumbnail })} />
    )
    const src = /<img[^>]*\ssrc="([^"]*)"/.exec(html)?.[1] || ""

    assert.match(
      decodeURIComponent(decodeHtmlAttribute(src)),
      /\/api\/notion-image\?pageId=page-1&blockId=page-1&source=attachment.*&optimize=1/
    )
  })

  test("only prioritize the first card image in server HTML", () => {
    const data = {
      ...makePost({ thumbnail: "/api/notion-image?blockId=test" }),
      blurDataURL: "data:image/webp;base64,AAAA",
    }
    const first = renderWithApp(<PostCard data={data} priority />)
    const later = renderWithApp(<PostCard data={data} />)

    for (const html of [first, later]) {
      assert.match(html, /<img[^>]*data:image\/webp;base64,AAAA/)
    }
    assert.match(first, /<img[^>]*fetchpriority="high"/i)
    assert.match(first, /<img[^>]*loading="eager"/)
    assert.match(later, /<img[^>]*loading="lazy"/)
    assert.doesNotMatch(later, /fetchpriority="high"/i)
  })

  test("load old S3 files through the image API", () => {
    const source =
      "https://prod-files-secure.s3.us-west-2.amazonaws.com/a/b/Untitled.png"
    const thumbnail = `https://www.notion.so/image/${encodeURIComponent(source)}?table=block&id=page-1&cache=v2`
    const html = renderWithApp(
      <PostCard data={makePost({ id: "page-1", thumbnail })} />
    )
    const src = /<img[^>]*\ssrc="([^"]*)"/.exec(html)?.[1] || ""

    assert.match(
      decodeURIComponent(decodeURIComponent(decodeHtmlAttribute(src))),
      /\/api\/notion-image\?.*source=https:\/\/prod-files-secure.*Untitled\.png&optimize=1/
    )
  })

  test("render no image without a thumbnail", () => {
    assert.doesNotMatch(renderWithApp(<PostCard data={makePost()} />), /<img/)
  })
})
