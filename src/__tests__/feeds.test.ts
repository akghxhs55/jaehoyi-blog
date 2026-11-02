import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CONFIG } from "site.config"
import { createRssXml, createSitemapXml } from "../../scripts/feeds"
import { makePost } from "./helpers/posts"

const locs = (xml: string) =>
  Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1])

describe("createSitemapXml", () => {
  test("lists the home page, list pages and posts", () => {
    const xml = createSitemapXml([makePost({ slug: "hello" })])

    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
    assert.deepEqual(locs(xml), [
      CONFIG.link,
      `${CONFIG.link}/page/1`,
      `${CONFIG.link}/hello`,
    ])
  })

  test("encodes tags, categories and non-ASCII slugs", () => {
    const xml = createSitemapXml([
      makePost({ slug: "한글", tags: ["🏗️ Dev"], category: ["일상"] }),
    ])

    assert.deepEqual(locs(xml).slice(2), [
      `${CONFIG.link}/tag/${encodeURIComponent("🏗️ Dev")}`,
      `${CONFIG.link}/category/${encodeURIComponent("일상")}`,
      `${CONFIG.link}/${encodeURI("한글")}`,
    ])
  })

  test("escapes XML special characters", () => {
    const xml = createSitemapXml([makePost({ slug: "a&b", tags: [] })])

    assert.ok(locs(xml).includes(`${CONFIG.link}/a&amp;b`))
  })

  test("uses post dates as lastmod", () => {
    const xml = createSitemapXml([
      makePost({ slug: "dated", date: { start_date: "2026-05-06" } }),
    ])

    assert.match(xml, /<lastmod>2026-05-06T00:00:00\.000Z<\/lastmod>/)
  })

  test("caps list pages at five", () => {
    const posts = Array.from({ length: CONFIG.postsPerPage * 7 }, () =>
      makePost()
    )

    const pages = locs(createSitemapXml(posts)).filter((loc) =>
      loc.includes("/page/")
    )

    assert.equal(pages.length, 5)
  })

  test("orders tags by usage and keeps fifty at most", () => {
    const posts = [
      makePost({ tags: ["rare", "common"] }),
      makePost({ tags: ["common"] }),
      makePost({
        tags: Array.from({ length: 60 }, (_, index) => `tag-${index}`),
      }),
    ]

    const tags = locs(createSitemapXml(posts)).filter((loc) =>
      loc.includes("/tag/")
    )

    assert.equal(tags.length, 50)
    assert.equal(tags[0], `${CONFIG.link}/tag/common`)
  })

  test("is valid for an empty blog", () => {
    assert.deepEqual(locs(createSitemapXml([])), [
      CONFIG.link,
      `${CONFIG.link}/page/1`,
    ])
  })
})

describe("createRssXml", () => {
  test("describes the blog", () => {
    const xml = createRssXml([])

    assert.match(xml, /<rss /)
    assert.ok(xml.includes(`<link>${CONFIG.link}</link>`))
    assert.ok(xml.includes(`<language><![CDATA[${CONFIG.lang}]]></language>`))
  })

  test("adds an item per post", () => {
    const xml = createRssXml([
      makePost({
        slug: "한글",
        title: "Hello & <world>",
        summary: "Summary",
        date: { start_date: "2026-05-06" },
      }),
    ])
    const url = `${CONFIG.link}/${encodeURIComponent("한글")}`

    assert.ok(xml.includes(`<link>${url}</link>`))
    assert.ok(xml.includes(`<guid isPermaLink="false">${url}</guid>`))
    assert.ok(xml.includes("Hello & <world>"))
    assert.ok(xml.includes("Summary"))
    assert.match(xml, /<pubDate>Wed, 06 May 2026/)
  })

  test("falls back to the blog description", () => {
    const xml = createRssXml([makePost({ summary: undefined })])

    assert.ok(xml.includes(`<![CDATA[${CONFIG.blog.description}]]>`))
  })
})
