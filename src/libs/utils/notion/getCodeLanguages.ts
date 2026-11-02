import { CodeBlock, ExtendedRecordMap } from "notion-types"
import { getBlockValue, getTextContent } from "notion-utils"

/** Lets a page skip code-only work, such as loading Prism or Mermaid. */
export const getCodeLanguages = (recordMap: ExtendedRecordMap) =>
  new Set(
    Object.values(recordMap.block).flatMap((entry) => {
      const block = getBlockValue(entry)
      if (block?.type !== "code") return []

      const { language } = (block as CodeBlock).properties
      return [getTextContent(language).toLowerCase()]
    })
  )
