import { useQuery } from "@tanstack/react-query"
import { queryKey } from "src/constants/queryKey"
import PostCard, { LikeCounts } from "src/routes/Feed/PostList/PostCard"
import type { FeedSlice } from "../feedSlice"

type Props = {
  posts: FeedSlice["posts"][number][]
}

const PostList: React.FC<Props> = ({ posts }) => {
  const slugs = posts.map((post) => post.slug)

  const { data: counts } = useQuery<Record<string, number>>({
    queryKey: queryKey.likeCounts(slugs),
    enabled: typeof window !== "undefined" && slugs.length > 0,
    staleTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 0,
    queryFn: async () => {
      const params = new URLSearchParams({ slugs: slugs.join(",") })
      const res = await fetch(`/api/likes?${params}`, { cache: "no-store" })
      if (!res.ok) throw new Error("Failed to fetch likes counts")
      const { counts } = (await res.json()) as {
        counts: Record<string, number>
      }
      return counts
    },
  })

  return (
    <div>
      {posts.length === 0 && (
        <p>No posts found. Try another keyword or filter.</p>
      )}
      <LikeCounts.Provider value={counts}>
        {posts.map((post, index) => (
          <PostCard key={post.id} data={post} priority={index === 0} />
        ))}
      </LikeCounts.Provider>
    </div>
  )
}

export default PostList
