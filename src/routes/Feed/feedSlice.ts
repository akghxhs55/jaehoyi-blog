import { paginate, parsePage } from "src/libs/utils/pagination"
import type { TPost } from "src/types"
import { filterFeedPosts } from "./filterFeedPosts"

export function getFeedSlice(
  posts: TPost[],
  query: NodeJS.Dict<string | string[]>
) {
  const { q, category, tag, order, tagMode } = query
  const results = filterFeedPosts({
    posts,
    tag,
    q: typeof q === "string" ? q : "",
    category: typeof category === "string" ? category : undefined,
    order: order === "asc" ? "asc" : "desc",
    tagMode: tagMode === "or" ? "or" : "and",
  })
  const { items, currentPage, totalPages } = paginate(
    results,
    parsePage(query.page) ?? 1
  )
  return {
    posts: items.map(
      ({
        id,
        title,
        slug,
        date,
        createdTime,
        summary,
        tags,
        category,
        thumbnail,
      }) => ({
        id,
        title,
        slug,
        createdTime,
        ...(date && { date }),
        ...(summary && { summary }),
        ...(tags && { tags }),
        ...(category && { category }),
        ...(thumbnail && { thumbnail }),
      })
    ),
    currentPage,
    totalPages,
    count: results.length,
  }
}
type Slice = ReturnType<typeof getFeedSlice>
export type FeedSlice = Omit<Slice, "posts"> & {
  posts: (Slice["posts"][number] & { blurDataURL?: string })[]
}
