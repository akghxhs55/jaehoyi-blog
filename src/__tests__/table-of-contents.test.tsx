import assert from "node:assert/strict"
import { describe, test } from "node:test"

import TableOfContents from "../routes/Detail/components/TableOfContents"
import { BLOCK_SHAPES, makeRecordMap } from "./helpers/notionRecordMap"
import { renderWithApp } from "./helpers/render"

const blocks = [
  { id: "page", type: "page", content: ["heading"] },
  { id: "heading", type: "header", properties: { title: [["First section"]] } },
]

describe("table of contents", () => {
  for (const shape of BLOCK_SHAPES) {
    test(`lists the headings of a ${shape} record map`, () => {
      const html = renderWithApp(
        <TableOfContents pageId="page" recordMap={makeRecordMap(blocks, shape)} />
      )

      assert.match(html, /First section/)
    })
  }

  test("renders nothing for a block that is not a page", () => {
    const html = renderWithApp(
      <TableOfContents
        pageId="heading"
        recordMap={makeRecordMap(blocks)}
      />
    )

    assert.equal(html, "")
  })
})
