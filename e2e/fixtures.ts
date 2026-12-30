import { TPost } from "../src/types"

export const DEV_TAG = "🏗️ Dev"
export const GAME_TAG = "🎮 Game"
export const CATEGORY = "일상"

const uuid = (index: number) =>
  `aaaaaaaa-aaaa-4aaa-8aaa-${String(index).padStart(12, "0")}`

const makePost = (index: number, overrides: Partial<TPost> = {}): TPost => ({
  id: uuid(index),
  slug: `post-${index}`,
  title: `Fixture post ${index}`,
  date: { start_date: `2026-01-${String(20 - index).padStart(2, "0")}` },
  type: ["Post"],
  status: ["Public"],
  createdTime: "2026-01-01T00:00:00.000Z",
  fullWidth: false,
  ...overrides,
})

export const DETAIL_SLUG = "post-1"

// Newest first, as getPosts returns them. Seven posts make two feed pages.
export const posts: TPost[] = [
  makePost(1, { tags: [DEV_TAG], title: "Building this blog" }),
  makePost(2, { tags: [GAME_TAG], category: [CATEGORY] }),
  makePost(3, { tags: [DEV_TAG, GAME_TAG], title: "Game engines" }),
  makePost(4),
  makePost(5),
  makePost(6),
  makePost(7),
  makePost(8, { slug: "detail-only", status: ["PublicOnDetail"] }),
  makePost(9, { slug: "about", type: ["Page"], title: "About page" }),
  makePost(10, { slug: "draft", status: ["Private"] }),
]

const block = (
  id: string,
  type: string,
  properties: Record<string, unknown> = {},
  extra: Record<string, unknown> = {}
) => ({
  role: "reader",
  value: { id, type, version: 1, alive: true, properties, ...extra },
})

const blockId = (pageIndex: number, blockIndex: number) =>
  `bbbbbbbb-bbbb-4bbb-8bbb-${String(pageIndex * 100 + blockIndex).padStart(12, "0")}`

const paragraph = (id: string, value: string) =>
  block(id, "text", { title: [[value]] })

export const CODE_TEXT = "const answer = 42"
export const SPOILER_TEXT = "the hidden ending"
export const MERMAID_TEXT = "graph TD; Start-->Finish"

export const makeRecordMap = (post: TPost, index: number) => {
  const ids = Array.from({ length: 7 }, (_, i) => blockId(index, i + 1))
  const [firstHeader, intro, spoiler, code, mermaid, secondHeader, outro] = ids

  return {
    block: {
      [post.id]: block(
        post.id,
        "page",
        { title: [[post.title]] },
        { content: ids, parent_table: "space", parent_id: "space", format: {} }
      ),
      [firstHeader]: block(firstHeader, "header", { title: [["First section"]] }),
      [intro]: paragraph(intro, `Body of ${post.title}`),
      [spoiler]: block(spoiler, "text", {
        title: [[SPOILER_TEXT, [["h", "purple_background"]]]],
      }),
      [code]: block(code, "code", {
        title: [[CODE_TEXT]],
        language: [["JavaScript"]],
      }),
      [mermaid]: block(mermaid, "code", {
        title: [[MERMAID_TEXT]],
        language: [["Mermaid"]],
      }),
      [secondHeader]: block(secondHeader, "header", {
        title: [["Second section"]],
      }),
      [outro]: index === 6
        ? block(outro, "image", {
            source: [["attachment:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa:sample.png"]],
            caption: [["A sample image"]],
          }, { format: { block_aspect_ratio: 1, block_width: 600 } })
        : paragraph(outro, "The end"),
    },
    collection: {},
    collection_view: {},
    collection_query: {},
    notion_user: {},
    signed_urls: {},
  }
}
