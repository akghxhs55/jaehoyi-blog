import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CONFIG } from "site.config"
import { buildJsonLd, MetaConfigProps } from "../components/MetaConfig"

type Schema = Record<string, any>

const post: MetaConfigProps = {
  title: "Hello",
  description: "A post",
  type: "Post",
  date: "2026-05-06T00:00:00.000Z",
  url: `${CONFIG.link}/hello`,
}

const find = (props: MetaConfigProps, type: string) =>
  ([buildJsonLd(props)].flat() as Schema[]).find(
    (schema) => schema["@type"] === type
  ) as Schema

describe("buildJsonLd", () => {
  test("identifies the author by the site and its profiles", () => {
    const { author, publisher } = find(post, "BlogPosting")

    assert.equal(author["@type"], "Person")
    assert.equal(author.url, `${CONFIG.link}/`)
    assert.ok(
      author.sameAs.includes(`https://github.com/${CONFIG.profile.github}`)
    )
    assert.deepEqual(publisher, author)
  })

  test("describes the topic of a post", () => {
    const posting = find(
      { ...post, tags: ["Game", "Review"], category: "Review" },
      "BlogPosting"
    )

    assert.equal(posting.keywords, "Game, Review")
    assert.equal(posting.articleSection, "Review")
  })

  test("uses the last edit as the modification date", () => {
    const modifiedDate = "2026-07-01T00:00:00.000Z"

    assert.equal(find(post, "BlogPosting").dateModified, post.date)
    assert.equal(
      find({ ...post, modifiedDate }, "BlogPosting").dateModified,
      modifiedDate
    )
  })

  test("puts the category between the home page and the post", () => {
    const items = (props: MetaConfigProps) =>
      find(props, "BreadcrumbList").itemListElement.map((entry: Schema) => [
        entry.position,
        entry.item,
      ])

    assert.deepEqual(items(post), [
      [1, `${CONFIG.link}/`],
      [2, post.url],
    ])
    assert.deepEqual(items({ ...post, category: "일상" }), [
      [1, `${CONFIG.link}/`],
      [2, `${CONFIG.link}/category/${encodeURIComponent("일상")}`],
      [3, post.url],
    ])
  })

  test("prefers a thumbnail over the generated card", () => {
    const [image] = find({ ...post, image: "/cover.png" }, "BlogPosting").image
    assert.equal(image, CONFIG.link + "/cover.png")
  })

  test("falls back to a generated image of the title", () => {
    const [image] = find({ ...post, title: "한글 제목" }, "BlogPosting").image

    assert.equal(image, `${CONFIG.link}/og/card?slug=hello`)
  })
})
