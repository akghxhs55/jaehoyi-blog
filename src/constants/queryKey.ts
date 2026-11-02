export const queryKey = {
  scheme: () => ["scheme"],
  post: (slug: string) => ["post", slug],
  likes: (slug: string) => ["likes", slug],
  likeCounts: (slugs: string[]) => ["likeCounts", slugs],
  comments: (slug: string) => ["comments", slug],
}
