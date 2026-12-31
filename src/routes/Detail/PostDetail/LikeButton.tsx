import { useTheme } from "@emotion/react"
import styled from "@emotion/styled"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai"
import { queryKey } from "src/constants/queryKey"
import { surfaceColor } from "src/styles"

type LikeState = {
  likes: number
  liked: boolean
}

type Props = {
  slug: string
}

const LikeButton: React.FC<Props> = ({ slug }) => {
  const theme = useTheme()
  const queryClient = useQueryClient()
  const key = queryKey.likes(slug)

  // Whether this browser liked the post is kept locally, which spares a KV read.
  const storageKey = `liked:${slug}`
  const rememberLike = (liked: boolean) => {
    if (liked) localStorage.setItem(storageKey, "1")
    else localStorage.removeItem(storageKey)
  }

  const { data } = useQuery<LikeState>({
    queryKey: key,
    enabled: typeof window !== "undefined",
    staleTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 0,
    queryFn: async () => {
      const params = new URLSearchParams({ slug })
      const res = await fetch(`/api/likes?${params}`, { cache: "no-store" })
      if (!res.ok) throw new Error("Failed to fetch likes")
      const { likes } = (await res.json()) as { likes: number }
      return { likes, liked: localStorage.getItem(storageKey) !== null }
    },
  })

  const likes = data?.likes ?? 0
  const liked = data?.liked ?? false
  const countLabel = `${likes} ${likes === 1 ? "like" : "likes"}`

  const mutation = useMutation({
    mutationFn: async (nextLiked: boolean): Promise<LikeState> => {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, nextLiked }),
      })
      if (!res.ok) throw new Error("Failed to toggle like")
      const { likes } = (await res.json()) as { likes: number }
      return { likes, liked: nextLiked }
    },
    onMutate: async (nextLiked) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<LikeState>(key)

      rememberLike(nextLiked)
      queryClient.setQueryData<LikeState>(key, {
        likes: Math.max(0, (previous?.likes ?? 0) + (nextLiked ? 1 : -1)),
        liked: nextLiked,
      })

      return { previous }
    },
    onError: (_error, nextLiked, context) => {
      rememberLike(!nextLiked)
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    // The response is enough here: a refetch would only spend another KV read.
    onSuccess: (state) => queryClient.setQueryData(key, state),
  })

  return (
    <Wrapper>
      <button
        onClick={() => mutation.mutate(!liked)}
        disabled={mutation.isPending}
        aria-label={`${countLabel}. ${liked ? "Unlike this post" : "Like this post"}`}
        aria-pressed={liked}
      >
        {liked ? (
          <AiFillHeart size={18} color={theme.colors.red} />
        ) : (
          <AiOutlineHeart size={18} />
        )}{" "}
        {likes}
      </button>
    </Wrapper>
  )
}

export default LikeButton

const Wrapper = styled.div`
  margin-top: 1rem;
  margin-bottom: 0.5rem;
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 9999px;
    border: 1px solid ${({ theme }) => theme.colors.surface1};
    background: ${surfaceColor};
    color: ${({ theme }) => theme.colors.text};
    cursor: pointer;
  }
  button svg {
    vertical-align: middle;
    transform: translateY(-1px);
  }
  button[disabled] {
    opacity: 0.85;
    cursor: default;
    border-color: ${({ theme }) => theme.colors.surface2};
  }
`
