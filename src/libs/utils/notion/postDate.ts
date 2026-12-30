import { TPost } from "src/types"

/** The date a post is published under: its Notion date, else its creation time. */
export const getPostDate = (post: Pick<TPost, "date" | "createdTime">) =>
  post.date?.start_date || post.createdTime

/** The last Notion edit, unless the post is published under a later date. */
export const getPostModifiedDate = (post: TPost) => {
  const published = getPostDate(post)
  const edited = post.lastEditedTime
  if (!edited) return published

  const editedAt = new Date(edited).getTime()
  if (Number.isNaN(editedAt)) return published

  return editedAt > new Date(published).getTime() ? edited : published
}

export const toIsoDate = (date: string) => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
}
