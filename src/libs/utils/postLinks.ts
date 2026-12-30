import type { PostDetail, TPost } from "src/types"
import { filterPosts } from "./notion/filterPosts"
import { getPostDate } from "./notion/postDate"

const MIN_SIMILARITY = 0.25
const link = ({ title, slug }: TPost) => ({ title, slug })
const tagsOf = (post: TPost) => new Set(post.tags?.filter((tag) => tag.trim()))

type PostLinks = Pick<PostDetail, "related" | "previous" | "next">

export function getPostLinks(post: TPost, posts: TPost[]): PostLinks {
  const feed = filterPosts(posts)
  const ordered = feed.sort(
    (a, b) =>
      Date.parse(getPostDate(a)) - Date.parse(getPostDate(b)) ||
      Date.parse(a.createdTime) - Date.parse(b.createdTime) ||
      a.slug.localeCompare(b.slug)
  )
  const index = ordered.findIndex((item) => item.id === post.id)
  if (index < 0) return {}

  const tags = new Map(feed.map((item) => [item.id, tagsOf(item)]))
  const frequency = new Map<string, number>()
  for (const group of tags.values()) {
    for (const tag of group) frequency.set(tag, (frequency.get(tag) ?? 0) + 1)
  }
  // Weighted Jaccard: rare tags contribute more to both overlap and union.
  const weight = (tag: string) =>
    1 + Math.log((feed.length + 1) / ((frequency.get(tag) ?? 0) + 1))
  const current = tagsOf(post)
  const similarity = (other: TPost) => {
    const candidate = tags.get(other.id)!
    let union = 0
    let overlap = 0
    for (const tag of new Set([...current, ...candidate])) {
      const value = weight(tag)
      union += value
      if (current.has(tag) && candidate.has(tag)) overlap += value
    }
    return union ? overlap / union : 0
  }
  const related = ordered
    .filter((item) => item.id !== post.id)
    .map((item) => ({ item, score: similarity(item) }))
    .filter(({ score }) => score >= MIN_SIMILARITY)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Date.parse(getPostDate(b.item)) - Date.parse(getPostDate(a.item))
    )
    .slice(0, 3)
    .map(({ item }) => link(item))
  return {
    related,
    ...(index > 0 && { previous: link(ordered[index - 1]) }),
    ...(index + 1 < ordered.length && { next: link(ordered[index + 1]) }),
  }
}
