import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CONFIG } from "site.config"
import { getFeedHref } from "../libs/utils/feedUrl"
import { paginate, parsePage } from "../libs/utils/pagination"

describe("getFeedHref", () => {
  test("uses the home page without a term", () => {
    assert.equal(getFeedHref({}), "/")
    assert.equal(getFeedHref({}, 2), "/page/2")
  })

  test("moves a single term into the path", () => {
    assert.equal(getFeedHref({ tag: "a b" }), "/tag/a%20b")
    assert.equal(getFeedHref({ category: "일상" }, 3), `/category/${encodeURIComponent("일상")}/page/3`)
  })

  test("keeps a second term in the query", () => {
    assert.equal(getFeedHref({ category: "c", tag: "t" }), "/category/c?tag=t")
    assert.equal(
      getFeedHref({ category: "c", tag: ["a", "b"] }),
      "/category/c?tag=a&tag=b"
    )
  })

  test("keeps a multi-tag selection in the query", () => {
    assert.equal(getFeedHref({ tag: ["a", "b"] }), "/?tag=a&tag=b")
  })

  test("drops the page parameter and empty values", () => {
    assert.equal(
      getFeedHref({ page: "2", tag: " ", category: "", q: undefined }),
      "/"
    )
    assert.equal(getFeedHref({ tag: [] }), "/")
  })

  test("keeps the other parameters", () => {
    assert.equal(
      getFeedHref({ tag: "t", q: "a b", order: "asc" }),
      "/tag/t?q=a%20b&order=asc"
    )
  })
})

describe("parsePage", () => {
  test("reads positive whole numbers", () => {
    assert.equal(parsePage("12"), 12)
    assert.equal(parsePage(["3", "4"]), 3)
  })

  for (const value of [undefined, "", "0", "-1", "1.5", "1e1", "abc"]) {
    test(`rejects ${JSON.stringify(value)}`, () => {
      assert.equal(parsePage(value), null)
    })
  }
})

describe("paginate", () => {
  const items = Array.from({ length: CONFIG.postsPerPage + 1 }, (_, i) => i)

  test("cuts the requested page", () => {
    assert.deepEqual(paginate(items, 2), {
      items: [CONFIG.postsPerPage],
      currentPage: 2,
      totalPages: 2,
    })
  })

  test("shows the last page past the end", () => {
    assert.equal(paginate(items, 99).currentPage, 2)
  })

  test("has one page when empty", () => {
    assert.deepEqual(paginate([], 1), {
      items: [],
      currentPage: 1,
      totalPages: 1,
    })
  })
})
