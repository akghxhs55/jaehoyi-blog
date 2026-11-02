import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { getCodeLanguages } from "../libs/utils/notion/getCodeLanguages"
import { BLOCK_SHAPES, makeRecordMap } from "./helpers/notionRecordMap"

const code = (id: string, language: string) => ({
  id,
  type: "code",
  properties: { language: [[language]], title: [["source"]] },
})

describe("getCodeLanguages", () => {
  for (const shape of BLOCK_SHAPES) {
    test(`reads the languages of a ${shape} record map`, () => {
      const recordMap = makeRecordMap(
        [
          { id: "page", type: "page" },
          code("a", "Mermaid"),
          code("b", "C#"),
        ],
        shape
      )

      assert.deepEqual([...getCodeLanguages(recordMap)], ["mermaid", "c#"])
    })
  }

  test("finds nothing in a page without code", () => {
    const recordMap = makeRecordMap([{ id: "page", type: "page" }])

    assert.equal(getCodeLanguages(recordMap).size, 0)
  })
})
