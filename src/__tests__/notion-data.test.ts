import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { mockModule } from "./helpers/mockModule"
import {
  BLOCK_SHAPES,
  COLLECTION_ID,
  makeCollectionPage,
  makePostBlock,
  makeRecordMap,
  schema,
  VIEW_ID,
  wrapBlock,
} from "./helpers/notionRecordMap"

const notion = {
  getUsers: async (_userId: unknown, _options?: unknown): Promise<unknown> => ({}),
}

mockModule("notion-client", {
  NotionAPI: class {
    getUsers = (userId: unknown, options: unknown) =>
      notion.getUsers(userId, options)
  },
})

const loadGetPageProperties = async () =>
  (await import("../apis/notion-client/getPageProperties")).default
const loadGetAllPageIds = async () =>
  (await import("../libs/utils/notion/getAllPageIds")).default

beforeEach(() => {
  notion.getUsers = async () => ({})
})

for (const shape of BLOCK_SHAPES) {
  describe(`getPageProperties with ${shape} blocks`, () => {
    const getProperties = async (properties: Record<string, unknown>) => {
      const getPageProperties = await loadGetPageProperties()
      const id = "page-1"
      const block = {
        [id]: wrapBlock(makePostBlock(id, properties), shape),
      } as any
      return getPageProperties(id, block, schema as any)
    }

    test("maps text, title and select properties by schema name", async () => {
      const post = await getProperties({
        title: [["Hello "], ["world"]],
        summary: [["Short summary"]],
        category: [["📖 Essay"]],
      })

      assert.equal(post.id, "page-1")
      assert.equal(post.title, "Hello world")
      assert.equal(post.slug, "slug-page-1")
      assert.equal(post.summary, "Short summary")
      assert.deepEqual(post.status, ["Public"])
      assert.deepEqual(post.type, ["Post"])
      assert.deepEqual(post.category, ["📖 Essay"])
    })

    test("splits multi-select values into arrays", async () => {
      const post = await getProperties({ tags: [["🏗️ Dev,🎮 Game"]] })

      assert.deepEqual(post.tags, ["🏗️ Dev", "🎮 Game"])
    })

    test("leaves an empty select undefined", async () => {
      const post = await getProperties({ tags: [[""]] })

      assert.equal(post.tags, undefined)
    })

    test("removes the Notion date marker from date values", async () => {
      const post = await getProperties({
        date: [
          ["‣", [["d", { type: "date", start_date: "2026-03-04" }]]],
        ],
      })

      assert.deepEqual(post.date, { start_date: "2026-03-04" })
    })

    test("maps file properties to a Notion image URL", async () => {
      const post = await getProperties({
        thumb: [["cover.png", [["a", "attachment:abc:cover.png"]]]],
      })

      assert.match(post.thumbnail ?? "", /^https:\/\/www\.notion\.so\/image\//)
      assert.match(post.thumbnail ?? "", /table=block/)
      assert.match(post.thumbnail ?? "", /id=page-1/)
    })

    test("ignores a malformed file property", async () => {
      const post = await getProperties({ thumb: [["cover.png"]] })

      assert.equal(post.thumbnail, undefined)
    })

    test("loads people through the Notion user API", async () => {
      notion.getUsers = async (userId) => {
        assert.deepEqual(userId, ["user-1"])
        return {
          recordMapWithRoles: {
            notion_user: {
              "user-1": {
                value: {
                  id: "user-1",
                  name: "Jaeho",
                  profile_photo: "https://example.com/me.png",
                },
              },
            },
          },
        }
      }

      const post = await getProperties({
        author: [["‣", [["u", "user-1"]]]],
      })

      assert.deepEqual(post.author, [
        {
          id: "user-1",
          name: "Jaeho",
          profile_photo: "https://example.com/me.png",
        },
      ])
    })

    test("does not invent a name for an unknown person", async () => {
      const post = await getProperties({
        author: [["‣", [["u", "user-1"]]]],
      })

      assert.deepEqual(post.author, [
        { id: "user-1", name: "", profile_photo: null },
      ])
    })

    test("ignores properties missing from the schema", async () => {
      const post = await getProperties({ unknownKey: [["value"]] })

      assert.equal(Object.values(post).includes("value"), false)
    })
  })
}

describe("getAllPageIds", () => {
  test("merges and de-duplicates the IDs of every view", async () => {
    const getAllPageIds = await loadGetAllPageIds()
    const recordMap = makeRecordMap([], "flat", {
      collection_query: {
        [COLLECTION_ID]: {
          a: { collection_group_results: { blockIds: ["1", "2"] } },
          b: { blockIds: ["2", "3"] },
          c: {},
        },
      },
    })

    assert.deepEqual(getAllPageIds(recordMap), ["1", "2", "3"])
  })

  test("reads a single view when a view ID is given", async () => {
    const getAllPageIds = await loadGetAllPageIds()
    const recordMap = makeCollectionPage([makePostBlock("1"), makePostBlock("2")])

    assert.deepEqual(getAllPageIds(recordMap, VIEW_ID.replace(/-/g, "")), [
      "1",
      "2",
    ])
  })
})
