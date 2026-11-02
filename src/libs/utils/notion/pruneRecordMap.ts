import { ExtendedRecordMap } from "notion-types"
import { getBlockValue } from "notion-utils"

type BlockEntry = ExtendedRecordMap["block"][string]

const sanitizeBlock = <T>(value: T): T => {
  const { crdt_data, crdt_format_version, ...block } = value as T & {
    crdt_data?: unknown
    crdt_format_version?: unknown
  }
  return block as T
}

/** Removes CRDT data from a block entry shaped `{ value }` or `{ value: { value } }`. */
const sanitizeBlockEntry = (entry: BlockEntry): BlockEntry => {
  const inner = entry.value as unknown as { value?: unknown } | undefined

  return {
    ...entry,
    value: inner?.value
      ? { ...inner, value: sanitizeBlock(inner.value) }
      : sanitizeBlock(entry.value),
  } as BlockEntry
}

const collectReachableBlockIds = (
  recordMap: ExtendedRecordMap,
  rootBlockId: string
) => {
  const reachable = new Set<string>()
  const queue = [rootBlockId]

  for (const id of queue) {
    const entry = recordMap.block?.[id]
    if (!entry || reachable.has(id)) continue

    reachable.add(id)
    queue.push(...(getBlockValue(entry)?.content ?? []))
  }

  return reachable
}

const hasReachableInlineCollection = (
  recordMap: ExtendedRecordMap,
  reachableBlockIds: Set<string>
) =>
  Array.from(reachableBlockIds).some((id) => {
    const type = getBlockValue(recordMap.block?.[id])?.type
    return type === "collection_view" || type === "collection_view_page"
  })

export const pruneRecordMap = (
  recordMap: ExtendedRecordMap,
  rootBlockId: string
): ExtendedRecordMap => {
  const reachableBlockIds = collectReachableBlockIds(recordMap, rootBlockId)
  const pruned: Partial<ExtendedRecordMap> = {
    ...recordMap,
    block: Object.fromEntries(
      Array.from(reachableBlockIds, (id) => [
        id,
        sanitizeBlockEntry(recordMap.block[id]),
      ])
    ),
  }

  if (!hasReachableInlineCollection(recordMap, reachableBlockIds)) {
    // react-notion-x still reads collection schema for page properties on
    // database-backed pages, but collection views and queries are not needed
    // unless the page itself contains an inline collection block.
    delete pruned.collection_view
    delete pruned.collection_query
  }

  return pruned as ExtendedRecordMap
}
