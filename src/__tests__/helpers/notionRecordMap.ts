import { ExtendedRecordMap } from "notion-types"

export type BlockShape = "flat" | "nested"

// Notion has served both { value: block } and { value: { value: block } }.
export const BLOCK_SHAPES: BlockShape[] = ["flat", "nested"]

export const wrapBlock = (block: Record<string, unknown>, shape: BlockShape) =>
  shape === "nested"
    ? { role: "reader", value: { role: "reader", value: block } }
    : { role: "reader", value: block }

type TestBlock = Record<string, unknown> & { id: string }

export const makeRecordMap = (
  blocks: TestBlock[],
  shape: BlockShape = "flat",
  extra: Record<string, unknown> = {}
) =>
  ({
    block: Object.fromEntries(
      blocks.map((block) => [block.id, wrapBlock(block, shape)])
    ),
    collection: {},
    collection_view: {},
    collection_query: {},
    notion_user: {},
    signed_urls: {},
    ...extra,
  }) as unknown as ExtendedRecordMap

export const text = (id: string, value: string, content: string[] = []) => ({
  id,
  type: "text",
  properties: { title: [[value]] },
  content,
})

// IDs and property keys of a Notion database used as the blog's post list.
export const ROOT_ID = "11111111-1111-4111-8111-111111111111"
export const VIEW_ID = "22222222-2222-4222-8222-222222222222"
export const COLLECTION_ID = "33333333-3333-4333-8333-333333333333"

export const schema = {
  title: { name: "title", type: "title" },
  slug: { name: "slug", type: "text" },
  summary: { name: "summary", type: "text" },
  date: { name: "date", type: "date" },
  tags: { name: "tags", type: "multi_select" },
  category: { name: "category", type: "select" },
  status: { name: "status", type: "select" },
  kind: { name: "type", type: "select" },
  thumb: { name: "thumbnail", type: "file" },
  author: { name: "author", type: "person" },
}

export const makePostBlock = (
  id: string,
  properties: Record<string, unknown> = {},
  overrides: Record<string, unknown> = {}
) => ({
  id,
  type: "page",
  parent_table: "collection",
  created_time: Date.UTC(2026, 0, 1),
  properties: {
    title: [[`Title ${id}`]],
    slug: [[`slug-${id}`]],
    status: [["Public"]],
    kind: [["Post"]],
    ...properties,
  },
  ...overrides,
})

export const makeCollectionPage = (
  postBlocks: TestBlock[],
  shape: BlockShape = "flat",
  rootType = "collection_view_page"
) => {
  const blockIds = postBlocks.map((block) => block.id)

  return makeRecordMap(
    [{ id: ROOT_ID, type: rootType }, ...postBlocks],
    shape,
    {
      collection: {
        [COLLECTION_ID]: wrapBlock({ id: COLLECTION_ID, schema }, shape),
      },
      collection_query: {
        [COLLECTION_ID]: {
          [VIEW_ID]: { collection_group_results: { blockIds } },
        },
      },
    }
  )
}
