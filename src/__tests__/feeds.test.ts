import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CONFIG } from "site.config"
import { createRssXml, createSitemapXml } from "../libs/feeds"
import { makePost } from "./helpers/posts"

const locs = (xml: string) =>
  Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1])

const lastmods = (xml: string) =>
  Object.fromEntries(
    Array.from(
      xml.matchAll(/<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g),
      (match) => [match[1], match[2]]
    )
  )

describe("createSitemapXml", () => {
  test("lists the home page and posts", () => {
    const xml = createSitemapXml([makePost({ slug: "hello" })])

    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
    assert.deepEqual(locs(xml), [CONFIG.link, `${CONFIG.link}/hello`])
  })

  test("leaves out the first list page, whose canonical URL is the home page", () => {
    const posts = Array.from({ length: CONFIG.postsPerPage * 2 }, () =>
      makePost()
    )

    const pages = locs(createSitemapXml(posts)).filter((loc) =>
      loc.includes("/page/")
    )

    assert.deepEqual(pages, [`${CONFIG.link}/page/2`])
  })

  test("encodes tags, categories and non-ASCII slugs", () => {
    const xml = createSitemapXml([
      makePost({ slug: "한글", tags: ["🏗️ Dev"], category: ["일상"] }),
    ])

    assert.deepEqual(locs(xml).slice(1), [
      `${CONFIG.link}/tag/${encodeURIComponent("🏗️ Dev")}`,
      `${CONFIG.link}/category/${encodeURIComponent("일상")}`,
      `${CONFIG.link}/${encodeURI("한글")}`,
    ])
  })

  test("leaves out hints that search engines ignore", () => {
    const xml = createSitemapXml([makePost()])

    assert.doesNotMatch(xml, /<changefreq>|<priority>/)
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

  test("prefers the last edit of a post as its lastmod", () => {
    const xml = createSitemapXml([
      makePost({
        slug: "edited",
        date: { start_date: "2026-05-06" },
        lastEditedTime: "2026-07-01T12:00:00.000Z",
      }),
    ])

    assert.equal(
      lastmods(xml)[`${CONFIG.link}/edited`],
      "2026-07-01T12:00:00.000Z"
    )
  })

  test("dates list pages by the newest change among their posts", () => {
    const xml = createSitemapXml([
      makePost({ tags: ["a"], date: { start_date: "2026-05-06" } }),
      makePost({
        tags: ["b"],
        date: { start_date: "2026-01-01" },
        lastEditedTime: "2026-07-01T12:00:00.000Z",
      }),
    ])
    const dates = lastmods(xml)

    assert.equal(dates[CONFIG.link], "2026-07-01T12:00:00.000Z")
    assert.equal(dates[`${CONFIG.link}/tag/a`], "2026-05-06T00:00:00.000Z")
    assert.equal(dates[`${CONFIG.link}/tag/b`], "2026-07-01T12:00:00.000Z")
  })

  test("caps list pages at five", () => {
    const posts = Array.from({ length: CONFIG.postsPerPage * 7 }, () =>
      makePost()
    )

    const pages = locs(createSitemapXml(posts)).filter((loc) =>
      loc.includes("/page/")
    )

    assert.deepEqual(
      pages,
      [2, 3, 4, 5].map((page) => `${CONFIG.link}/page/${page}`)
    )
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
    const xml = createSitemapXml([])

    assert.deepEqual(locs(xml), [CONFIG.link])
    assert.doesNotMatch(xml, /<lastmod>/)
  })
})

describe("feed routes", () => {
  for (const route of ["sitemap.xml", "feed.xml"]) {
    test(`${route} is regenerated as often as the pages`, async () => {
      const { dynamic, revalidate } = await import(`../app/${route}/route`)

      assert.equal(dynamic, "force-static")
      assert.equal(revalidate, CONFIG.revalidateTime)
    })
  }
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
