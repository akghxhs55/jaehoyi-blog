import { ExtendedRecordMap } from "notion-types"

export type TPostStatus = "Private" | "Public" | "PublicOnDetail"
export type TPostType = "Post" | "Paper" | "Page"

export type TPost = {
  id: string
  date?: { start_date: string }
  type: TPostType[]
  slug: string
  tags?: string[]
  category?: string[]
  summary?: string
  author?: {
    id: string
    name: string
    profile_photo?: string | null
  }[]
  title: string
  status: TPostStatus[]
  createdTime: string
  /** ISO time of the last Notion edit. Missing from posts cached before it existed. */
  lastEditedTime?: string
  fullWidth: boolean
  thumbnail?: string
  excerpt?: string
}

export type PostDetail = TPost & {
  related?: Pick<TPost, "title" | "slug">[]
  previous?: Pick<TPost, "title" | "slug">
  next?: Pick<TPost, "title" | "slug">
  recordMap: ExtendedRecordMap
}

export type TPosts = TPost[]

export type SchemeType = "light" | "dark"

export type TagMode = "and" | "or"
export type FeedOrder = "asc" | "desc"

export type CommentData = {
  id: string
  date: number
  author: string
  content: string
}
