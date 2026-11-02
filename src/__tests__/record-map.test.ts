import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { getRecordMapExcerpt } from "../libs/utils/notion/getRecordMapExcerpt"
import { pruneRecordMap } from "../libs/utils/notion/pruneRecordMap"
import {
  BLOCK_SHAPES,
  makeRecordMap,
  text,
} from "./helpers/notionRecordMap"

const blockValue = (entry: any) => entry?.value?.value || entry?.value

for (const shape of BLOCK_SHAPES) {
  describe(`pruneRecordMap with ${shape} blocks`, () => {
    test("keeps only blocks reachable from the page", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["child"] },
          { id: "child", type: "toggle", content: ["grandchild"] },
          text("grandchild", "kept"),
          text("orphan", "removed"),
        ],
        shape
      )

      const pruned = pruneRecordMap(recordMap, "root")

      assert.deepEqual(Object.keys(pruned.block).sort(), [
        "child",
        "grandchild",
        "root",
      ])
    })

    test("removes CRDT data without changing the block", () => {
      const recordMap = makeRecordMap(
        [
          {
            id: "root",
            type: "page",
            properties: { title: [["Title"]] },
            crdt_data: { large: true },
            crdt_format_version: 1,
          },
        ],
        shape
      )

      const value = blockValue(pruneRecordMap(recordMap, "root").block.root)

      assert.equal(value.crdt_data, undefined)
      assert.equal(value.crdt_format_version, undefined)
      assert.deepEqual(value.properties, { title: [["Title"]] })
    })

    test("preserves the wrapper shape of the block entry", () => {
      const recordMap = makeRecordMap([{ id: "root", type: "page" }], shape)
      const entry: any = pruneRecordMap(recordMap, "root").block.root

      assert.equal(entry.role, "reader")
      assert.equal(blockValue(entry).id, "root")
      assert.equal(Boolean(entry.value.value), shape === "nested")
    })

    test("does not mutate the cached record map", () => {
      const recordMap = makeRecordMap(
        [{ id: "root", type: "page", crdt_data: {} }, text("orphan", "x")],
        shape
      )

      pruneRecordMap(recordMap, "root")

      assert.ok(recordMap.block.orphan)
      assert.ok("crdt_data" in blockValue(recordMap.block.root))
    })

    test("drops collection views when the page has no inline collection", () => {
      const recordMap = makeRecordMap([{ id: "root", type: "page" }], shape, {
        collection: { c: {} },
        collection_view: { v: {} },
        collection_query: { c: {} },
      })

      const pruned = pruneRecordMap(recordMap, "root") as any

      assert.equal(pruned.collection_view, undefined)
      assert.equal(pruned.collection_query, undefined)
      assert.deepEqual(pruned.collection, { c: {} })
    })

    test("keeps collection views for an inline collection", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["table"] },
          { id: "table", type: "collection_view" },
        ],
        shape,
        { collection_view: { v: {} }, collection_query: { c: {} } }
      )

      const pruned = pruneRecordMap(recordMap, "root") as any

      assert.deepEqual(pruned.collection_view, { v: {} })
      assert.deepEqual(pruned.collection_query, { c: {} })
    })

    test("keeps signed URLs needed by the image proxy", () => {
      const signedUrls = { root: "https://file.notion.so/image.png" }
      const recordMap = makeRecordMap([{ id: "root", type: "page" }], shape, {
        signed_urls: signedUrls,
      })

      assert.deepEqual(pruneRecordMap(recordMap, "root").signed_urls, signedUrls)
    })

    test("stops on circular block references", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["child"] },
          { id: "child", type: "toggle", content: ["root", "missing"] },
        ],
        shape
      )

      assert.deepEqual(
        Object.keys(pruneRecordMap(recordMap, "root").block).sort(),
        ["child", "root"]
      )
    })
  })

  describe(`getRecordMapExcerpt with ${shape} blocks`, () => {
    test("uses the first block that has text", () => {
      const recordMap = makeRecordMap(
        [
          {
            id: "root",
            type: "page",
            properties: { title: [["Page title"]] },
            content: ["divider", "first", "second"],
          },
          { id: "divider", type: "divider" },
          text("first", "First paragraph"),
          text("second", "Second paragraph"),
        ],
        shape
      )

      assert.equal(getRecordMapExcerpt(recordMap, "root"), "First paragraph")
    })

    test("searches inside nested blocks", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["column"] },
          { id: "column", type: "column", content: ["nested"] },
          text("nested", "Nested text"),
        ],
        shape
      )

      assert.equal(getRecordMapExcerpt(recordMap, "root"), "Nested text")
    })

    test("joins rich text and collapses whitespace", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["rich"] },
          {
            id: "rich",
            type: "text",
            properties: {
              title: [["Hello\n  "], ["bold", [["b"]]], ["  world "]],
            },
          },
        ],
        shape
      )

      assert.equal(getRecordMapExcerpt(recordMap, "root"), "Hello bold world")
    })

    test("truncates long text at a word boundary", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["long"] },
          text("long", "word ".repeat(10).trim()),
        ],
        shape
      )

      assert.equal(
        getRecordMapExcerpt(recordMap, "root", { maxLength: 12 }),
        "word word..."
      )
    })

    test("cuts text without spaces at the maximum length", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["long"] },
          text("long", "가".repeat(200)),
        ],
        shape
      )

      assert.equal(
        getRecordMapExcerpt(recordMap, "root"),
        `${"가".repeat(155)}...`
      )
    })

    test("returns an empty string for a page without text", () => {
      const recordMap = makeRecordMap(
        [
          { id: "root", type: "page", content: ["loop"] },
          { id: "loop", type: "toggle", content: ["root", "loop"] },
        ],
        shape
      )

      assert.equal(getRecordMapExcerpt(recordMap, "root"), "")
    })
  })
}
