import { ExtendedRecordMap } from "notion-types"
import { getBlockValue } from "notion-utils"

type ExcerptOptions = {
  maxLength?: number
}

const DEFAULT_MAX_LENGTH = 155

const getRichTextPlainText = (richText: unknown) => {
  if (!Array.isArray(richText)) return ""

  return richText
    .map((part) => (Array.isArray(part) ? part[0] : ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

const truncate = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text

  const sliced = text.slice(0, maxLength + 1)
  const lastSpace = sliced.lastIndexOf(" ")
  const end = lastSpace > Math.floor(maxLength * 0.6) ? lastSpace : maxLength

  return `${sliced.slice(0, end).trim()}...`
}

export const getRecordMapExcerpt = (
  recordMap: ExtendedRecordMap,
  rootBlockId: string,
  { maxLength = DEFAULT_MAX_LENGTH }: ExcerptOptions = {}
) => {
  const root = getBlockValue(recordMap.block?.[rootBlockId])
  const queue = [...(root?.content ?? [])]
  const visited = new Set<string>()

  for (const id of queue) {
    if (visited.has(id)) continue
    visited.add(id)

    const block = getBlockValue(recordMap.block?.[id])
    if (!block) continue

    const text = getRichTextPlainText(block.properties?.title)
    if (text) return truncate(text, maxLength)

    queue.push(...(block.content ?? []))
  }

  return ""
}
