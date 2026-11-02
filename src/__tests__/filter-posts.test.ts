import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { getAllSelectItemsFromPosts } from "../libs/utils/notion/getAllSelectItemsFromPosts"
import { detailPostFilter, filterPosts } from "../libs/utils/notion/filterPosts"
import { filterPosts as filterFeedPosts } from "../routes/Feed/PostList/filterPosts"
import { makePost } from "./helpers/posts"

const slugs = (posts: { slug: string }[]) => posts.map((post) => post.slug)

describe("post visibility", () => {
  const posts = [
    makePost({ slug: "public" }),
    makePost({ slug: "private", status: ["Private"] }),
    makePost({ slug: "detail-only", status: ["PublicOnDetail"] }),
    makePost({ slug: "page", type: ["Page"] }),
    makePost({ slug: "paper", type: ["Paper"] }),
    makePost({ slug: "no-title", title: "" }),
    makePost({ slug: "" }),
  ]

  test("shows only public posts in lists by default", () => {
    assert.deepEqual(slugs(filterPosts(posts)), ["public"])
  })

  test("keeps every publicly reachable document for detail pages", () => {
    assert.deepEqual(slugs(filterPosts(posts, detailPostFilter)), [
      "public",
      "detail-only",
      "page",
      "paper",
    ])
  })

  test("does not hide a public post because of a future date", () => {
    const future = makePost({ date: { start_date: "2099-01-01" } })

    assert.deepEqual(filterPosts([future]), [future])
  })
})

describe("feed filtering", () => {
  const dev = makePost({
    slug: "dev",
    title: "Building a blog",
    summary: "Notion notes",
    tags: ["🏗️ Dev"],
    category: ["Tech"],
    date: { start_date: "2026-02-01" },
  })
  const game = makePost({
    slug: "game",
    title: "Playing games",
    tags: ["🎮 Game"],
    category: ["Life"],
    date: { start_date: "2026-03-01" },
  })
  const both = makePost({
    slug: "both",
    title: "Game engines",
    tags: ["🏗️ Dev", "🎮 Game"],
    category: ["Tech"],
    date: { start_date: "2026-01-01" },
  })
  const untagged = makePost({
    slug: "untagged",
    title: "Other",
    date: { start_date: "2025-01-01" },
  })
  const posts = [dev, game, both, untagged]

  test("sorts newest first by default", () => {
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "" })), [
      "game",
      "dev",
      "both",
      "untagged",
    ])
  })

  test("sorts oldest first when requested", () => {
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "", order: "asc" })), [
      "untagged",
      "both",
      "dev",
      "game",
    ])
  })

  test("falls back to the created time when a post has no date", () => {
    const noDate = makePost({
      slug: "no-date",
      date: undefined,
      createdTime: "2026-04-01T00:00:00.000Z",
    })

    assert.equal(slugs(filterFeedPosts({ posts: [dev, noDate], q: "" }))[0], "no-date")
  })

  test("does not mutate the given posts", () => {
    const input = [...posts]

    filterFeedPosts({ posts: input, q: "", order: "asc" })

    assert.deepEqual(input, posts)
  })

  test("searches title, summary and tags case-insensitively", () => {
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "BUILDING" })), ["dev"])
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "notion" })), ["dev"])
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "🎮" })), ["game", "both"])
  })

  test("requires every selected tag in AND mode", () => {
    assert.deepEqual(
      slugs(filterFeedPosts({ posts, q: "", tag: ["🏗️ Dev", "🎮 Game"] })),
      ["both"]
    )
  })

  test("accepts any selected tag in OR mode", () => {
    assert.deepEqual(
      slugs(
        filterFeedPosts({
          posts,
          q: "",
          tag: ["🏗️ Dev", "🎮 Game"],
          tagMode: "or",
        })
      ),
      ["game", "dev", "both"]
    )
  })

  test("accepts a single tag and a comma-separated tag string", () => {
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "", tag: "🎮 Game" })), [
      "game",
      "both",
    ])
    assert.deepEqual(
      slugs(filterFeedPosts({ posts, q: "", tag: "🏗️ Dev,🎮 Game" })),
      ["both"]
    )
  })

  test("filters by category", () => {
    assert.deepEqual(slugs(filterFeedPosts({ posts, q: "", category: "Tech" })), [
      "dev",
      "both",
    ])
  })

  test("combines query, tag and category", () => {
    assert.deepEqual(
      slugs(
        filterFeedPosts({
          posts,
          q: "engines",
          tag: "🎮 Game",
          category: "Tech",
        })
      ),
      ["both"]
    )
  })
})

describe("getAllSelectItemsFromPosts", () => {
  const posts = [
    makePost({ tags: ["a", "b"], category: ["x"] }),
    makePost({ tags: ["a"] }),
    makePost(),
  ]

  test("counts how many posts use each tag", () => {
    assert.deepEqual(getAllSelectItemsFromPosts("tags", posts), { a: 2, b: 1 })
  })

  test("counts categories the same way", () => {
    assert.deepEqual(getAllSelectItemsFromPosts("category", posts), { x: 1 })
  })
})
