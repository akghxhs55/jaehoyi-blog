import assert from "node:assert/strict"
import { test } from "node:test"
import { getPostLinks } from "../libs/utils/postLinks"
import { makePost } from "./helpers/posts"

const dated = (day: number, tags: string[] = []) =>
  makePost({
    date: { start_date: `2026-01-0${day}` },
    tags,
    category: ["Tech"],
  })

test("orders public posts by publication time and omits missing neighbors", () => {
  const first = dated(1),
    center = dated(3),
    last = dated(5)
  const hidden = makePost({ ...dated(2), status: ["PublicOnDetail"] })
  const draft = makePost({ ...dated(4), status: ["Private"] })
  const posts = [last, first, draft, center, hidden]
  const result = getPostLinks(center, posts)
  assert.equal(result.previous?.slug, first.slug)
  assert.equal(result.next?.slug, last.slug)
  assert.equal(getPostLinks(first, posts).previous, undefined)
  assert.equal(getPostLinks(last, posts).next, undefined)
  assert.deepEqual(getPostLinks(hidden, posts), {})
  assert.deepEqual(result.related, [])
})

test("breaks publication ties by creation time", () => {
  const older = dated(1)
  const newer = makePost({ ...dated(1), createdTime: "2026-01-01T05:00:00Z" })
  assert.equal(getPostLinks(newer, [newer, older]).previous?.slug, older.slug)
})

test("ranks rare overlap higher and discards weak and category-only matches", () => {
  const current = dated(1, ["common", "rare"])
  const rare = dated(2, ["rare", "rare"])
  const common = dated(3, ["common"])
  const weak = dated(4, ["common", "a", "b", "c", "d"])
  const posts = [current, common, weak, rare, dated(5)]
  assert.deepEqual(
    getPostLinks(current, posts).related?.map((p) => p.slug),
    [rare.slug, common.slug]
  )
})
