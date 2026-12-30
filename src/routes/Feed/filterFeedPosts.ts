import { DEFAULT_CATEGORY } from "src/constants"
import { getPostDate } from "src/libs/utils/notion/postDate"
import { FeedOrder, TagMode, TPost } from "src/types"

type FilterFeedPostsParams = {
  posts: TPost[]
  q: string
  tag?: string | string[]
  category?: string
  order?: FeedOrder
  tagMode?: TagMode
}

/** Reads the selected tags from a `tag` query value, which may be comma separated. */
export const parseSelectedTags = (tag: string | string[] | undefined) =>
  Array.isArray(tag) ? tag : tag ? tag.split(",").filter(Boolean) : []

const matchesQuery = (post: TPost, q: string) =>
  !q ||
  [post.title, post.summary, ...(post.tags ?? []), ...(post.category ?? [])]
    .join(" ")
    .normalize("NFC")
    .toLowerCase()
    .includes(q)

const matchesTags = (post: TPost, selectedTags: string[], tagMode: TagMode) => {
  if (selectedTags.length === 0) return true

  const hasTag = (tag: string) => post.tags?.includes(tag)
  return tagMode === "or"
    ? selectedTags.some(hasTag)
    : selectedTags.every(hasTag)
}

const matchesCategory = (post: TPost, category: string) =>
  category === DEFAULT_CATEGORY || post.category?.includes(category)

const getPostTime = (post: TPost) => new Date(getPostDate(post)).getTime()

export function filterFeedPosts({
  posts,
  q,
  tag,
  category = DEFAULT_CATEGORY,
  order = "desc",
  tagMode = "and",
}: FilterFeedPostsParams): TPost[] {
  const keyword = q.trim().normalize("NFC").toLowerCase()
  const selectedTags = parseSelectedTags(tag)

  return posts
    .filter(
      (post) =>
        matchesQuery(post, keyword) &&
        matchesTags(post, selectedTags, tagMode) &&
        matchesCategory(post, category)
    )
    .sort((a, b) =>
      order === "asc"
        ? getPostTime(a) - getPostTime(b)
        : getPostTime(b) - getPostTime(a)
    )
}
