import { TPosts, TPostStatus, TPostType } from "src/types"

export type FilterPostsOptions = {
  acceptStatus?: TPostStatus[]
  acceptType?: TPostType[]
}

export const detailPostFilter: FilterPostsOptions = {
  acceptStatus: ["Public", "PublicOnDetail"],
  acceptType: ["Paper", "Post", "Page"],
}

export function filterPosts(
  posts: TPosts,
  { acceptStatus = ["Public"], acceptType = ["Post"] }: FilterPostsOptions = {}
) {
  return posts.filter(
    (post) =>
      post.title &&
      post.slug &&
      // Notion omits empty properties, so a draft may have neither of these.
      acceptStatus.includes(post.status?.[0]) &&
      acceptType.includes(post.type?.[0])
  )
}
