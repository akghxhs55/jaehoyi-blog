import assert from "node:assert/strict"
import { describe, test } from "node:test"

import Pagination from "../components/Pagination"
import { decodeHtmlAttribute, renderWithApp } from "./helpers/render"

const render = (
  currentPage: number,
  totalPages: number,
  query: Parameters<typeof renderWithApp>[1] = {}
) =>
  renderWithApp(
    <Pagination currentPage={currentPage} totalPages={totalPages} />,
    query
  )

const pageNumbers = (html: string) =>
  Array.from(
    html.matchAll(/class="page-number"[^>]*>(\d+)</g),
    (match) => Number(match[1])
  )

const hrefs = (html: string) =>
  Array.from(html.matchAll(/href="([^"]*)"/g), (match) =>
    decodeHtmlAttribute(match[1])
  )

const hrefOf = (html: string, label: string) => {
  const anchor = new RegExp(`<a[^>]*aria-label="${label}"[^>]*>`).exec(html)?.[0]
  const href = anchor && /href="([^"]*)"/.exec(anchor)?.[1]
  return href && decodeHtmlAttribute(href)
}

describe("visible page window", () => {
  for (const [current, total, expected] of [
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [1, 10, [1, 2, 3, 4, 5]],
    [2, 10, [1, 2, 3, 4, 5]],
    [5, 10, [3, 4, 5, 6, 7]],
    [9, 10, [6, 7, 8, 9, 10]],
    [10, 10, [6, 7, 8, 9, 10]],
  ] as const) {
    test(`page ${current} of ${total}`, () => {
      assert.deepEqual(pageNumbers(render(current, total)), expected)
    })
  }
})

describe("move buttons", () => {
  test("disables first and previous on the first page", () => {
    const html = render(1, 3)

    assert.equal(hrefOf(html, "First page"), undefined)
    assert.equal(hrefOf(html, "Previous page"), undefined)
    assert.equal(hrefOf(html, "Next page"), "/page/2")
    assert.equal(hrefOf(html, "Last page"), "/page/3")
  })

  test("disables next and last on the last page", () => {
    const html = render(3, 3)

    assert.equal(hrefOf(html, "First page"), "/")
    assert.equal(hrefOf(html, "Previous page"), "/page/2")
    assert.equal(hrefOf(html, "Next page"), undefined)
    assert.equal(hrefOf(html, "Last page"), undefined)
  })

  test("marks the current page and shows the total", () => {
    const html = render(2, 3)

    assert.match(html, /aria-current="page"[^>]*>2</)
    assert.match(html, /Page 2 \/ 3/)
  })
})

describe("page links", () => {
  test("use the home page as the first page", () => {
    assert.deepEqual(hrefs(render(1, 2)).slice(0, 2), ["/", "/page/2"])
  })

  test("drop the current page parameter", () => {
    assert.ok(hrefs(render(2, 3, { page: "2" })).every((href) => !href.includes("page=")))
  })

  test("stay inside an encoded tag", () => {
    const tag = "🏗️ Dev"
    const base = `/tag/${encodeURIComponent(tag)}`

    assert.deepEqual(hrefs(render(1, 2, { tag })).slice(0, 2), [
      base,
      `${base}/page/2`,
    ])
  })

  test("encode URL syntax characters in a tag", () => {
    assert.deepEqual(hrefs(render(1, 2, { tag: "C#/C++" })).slice(0, 2), [
      "/tag/C%23%2FC%2B%2B",
      "/tag/C%23%2FC%2B%2B/page/2",
    ])
  })

  test("stay inside an encoded category", () => {
    const category = "일상"
    const base = `/category/${encodeURIComponent(category)}`

    assert.deepEqual(hrefs(render(1, 2, { category })).slice(0, 2), [
      base,
      `${base}/page/2`,
    ])
  })

  test("keep every tag of a multi-tag selection in the query", () => {
    const html = render(1, 2, { tag: ["🏗️ Dev", "🎮 Game"], tagMode: "or" })
    const query =
      `tag=${encodeURIComponent("🏗️ Dev")}` +
      `&tag=${encodeURIComponent("🎮 Game")}&tagMode=or`

    assert.deepEqual(hrefs(html).slice(0, 2), [`/?${query}`, `/page/2?${query}`])
  })

  test("keep search and order parameters", () => {
    const html = render(1, 2, { q: "a b", order: "asc" })

    assert.ok(hrefs(html).includes("/page/2?q=a%20b&order=asc"))
  })
})
