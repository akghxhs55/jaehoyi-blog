import { TPost } from "src/types"

/** The date a post is published under: its Notion date, else its creation time. */
export const getPostDate = (post: TPost) =>
  post.date?.start_date || post.createdTime

export const toIsoDate = (date: string) => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
}
