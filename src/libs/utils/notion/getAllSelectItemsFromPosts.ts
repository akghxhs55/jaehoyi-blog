import { TPosts } from "src/types"

type SelectKey = "tags" | "category"

export function getAllSelectItemsFromPosts(key: SelectKey, posts: TPosts) {
  const counts: Record<string, number> = {}

  for (const item of posts.flatMap((post) => post[key] ?? [])) {
    counts[item] = (counts[item] ?? 0) + 1
  }

  return counts
}

/** Names of the most used tags or categories, most used first. */
export const getTopSelectItems = (key: SelectKey, posts: TPosts, limit = 50) =>
  Object.entries(getAllSelectItemsFromPosts(key, posts))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([item]) => item)
