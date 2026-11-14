import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { getPostModifiedDate } from "../libs/utils/notion"
import { makePost } from "./helpers/posts"

describe("getPostModifiedDate", () => {
  const date = { start_date: "2026-05-06" }

  test("is the last edit when it follows the publication", () => {
    const post = makePost({ date, lastEditedTime: "2026-07-01T12:00:00.000Z" })

    assert.equal(getPostModifiedDate(post), "2026-07-01T12:00:00.000Z")
  })

  test("is never earlier than the publication date", () => {
    const post = makePost({ date, lastEditedTime: "2026-03-01T12:00:00.000Z" })

    assert.equal(getPostModifiedDate(post), "2026-05-06")
  })

  test("falls back to the publication date", () => {
    assert.equal(getPostModifiedDate(makePost({ date })), "2026-05-06")
    assert.equal(
      getPostModifiedDate(makePost({ date, lastEditedTime: "not a date" })),
      "2026-05-06"
    )
  })
})
