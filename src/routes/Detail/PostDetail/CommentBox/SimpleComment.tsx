import styled from "@emotion/styled"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { queryKey } from "src/constants/queryKey"
import { formatDate } from "src/libs/utils"
import { CommentData } from "src/types"

type Props = {
  slug: string
}

// The CDN keeps comments for 5 minutes, so a new one is shown from local storage
// until it can appear in the server response.
const LOCAL_COMMENT_TTL_MS = 5 * 60 * 1000

const localCommentsKey = (slug: string) => `local_comments_${slug}`

const getRecentLocalComments = (slug: string): CommentData[] => {
  try {
    const stored = localStorage.getItem(localCommentsKey(slug))
    if (!stored) return []

    const comments: CommentData[] = JSON.parse(stored)
    return comments.filter(
      (comment) => Date.now() - comment.date < LOCAL_COMMENT_TTL_MS
    )
  } catch {
    return []
  }
}

const SimpleComment: React.FC<Props> = ({ slug }) => {
  const queryClient = useQueryClient()
  const [author, setAuthor] = useState("")
  const [content, setContent] = useState("")
  const [localComments, setLocalComments] = useState<CommentData[]>(() =>
    getRecentLocalComments(slug)
  )

  const { data: serverComments, isLoading } = useQuery<CommentData[]>({
    queryKey: queryKey.comments(slug),
    queryFn: async () => {
      const params = new URLSearchParams({ slug })
      const res = await fetch(`/api/comments?${params}`)
      if (!res.ok) throw new Error("Failed to fetch comments")
      return res.json()
    },
    // Keep data fresh but respect quota
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  const mutation = useMutation({
    mutationFn: async (newVal: {
      website: string
      author: string
      content: string
    }) => {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, ...newVal }),
      })
      if (!res.ok) throw new Error("Failed to post comment")
      return res.json()
    },
    onSuccess: (newComment: CommentData) => {
      queryClient.setQueryData<CommentData[]>(
        queryKey.comments(slug),
        (old = []) => [newComment, ...old]
      )

      const updatedLocal = [newComment, ...localComments]
      setLocalComments(updatedLocal)
      localStorage.setItem(localCommentsKey(slug), JSON.stringify(updatedLocal))

      setContent("")
      setAuthor("")
    },
  })

  // A comment can be both in local storage and in the server response.
  const displayedComments = useMemo(() => {
    const combined = [...localComments, ...(serverComments ?? [])]
    const unique = new Map(combined.map((comment) => [comment.id, comment]))
    return Array.from(unique.values()).sort((a, b) => b.date - a.date)
  }, [serverComments, localComments])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!content.trim()) return
    const website = String(
      new FormData(event.currentTarget).get("website") || ""
    )
    mutation.mutate({ website, author: author || "Anonymous", content })
  }

  return (
    <StyledWrapper>
      <div className="comment-header">💬 Comments ({displayedComments.length})</div>

      <form onSubmit={handleSubmit} className="comment-form">
        <input name="website" autoComplete="off" tabIndex={-1} hidden />
        <input
          aria-label="Name (optional)"
          maxLength={50}
          placeholder="Name (optional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          className="input-author"
        />
        <textarea
          aria-label="Comment"
          maxLength={1000}
          placeholder="Leave a comment..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          rows={3}
          className="input-content"
        />
        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Posting..." : "Post Comment"}
        </button>
        {mutation.isError && (
          <p className="error" role="alert">
            Could not post your comment. Please try again in a minute.
          </p>
        )}
      </form>

      <div className="comment-list">
        {isLoading && <div className="loading">Loading comments...</div>}
        {displayedComments.map((c) => (
          <div key={c.id} className="comment-item">
            <div className="meta">
              <span className="author">{c.author}</span>
              <span className="date">{formatDate(c.date, "en-US")}</span>
            </div>
            <div className="body">{c.content}</div>
          </div>
        ))}
      </div>
    </StyledWrapper>
  )
}

export default SimpleComment

const StyledWrapper = styled.div`
  margin-top: 2rem;
  border-top: 1px solid ${({ theme }) => theme.colors.surface1};
  padding-top: 2rem;

  .comment-header {
    font-size: 1.25rem;
    font-weight: 700;
    margin-bottom: 1rem;
    color: ${({ theme }) => theme.colors.text};
  }

  .comment-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 2rem;

    .input-author,
    .input-content {
      padding: 0.75rem;
      border-radius: 8px;
      border: 1px solid ${({ theme }) => theme.colors.surface1};
      background: ${({ theme }) => theme.colors.mantle};
      color: ${({ theme }) => theme.colors.text};
      font-size: 16px;
      &::placeholder {
        color: ${({ theme }) => theme.colors.subtext1};
        opacity: 1;
      }
      font-family: inherit;
      resize: vertical;

      &:focus {
        outline: 2px solid ${({ theme }) => theme.colors.mauve};
        border-color: ${({ theme }) => theme.colors.mauve};
      }
    }

    .error {
      margin: 0;
      align-self: flex-end;
      font-size: 0.85rem;
      color: ${({ theme }) => theme.colors.red};
    }

    button {
      align-self: flex-end;
      padding: 0.5rem 1rem;
      border-radius: 6px;
      background: ${({ theme }) => theme.colors.mauve};
      color: ${({ theme }) => theme.colors.base};
      border: none;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.2s;

      &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
      &:hover:not(:disabled) {
        opacity: 0.9;
      }
    }
  }

  .comment-list {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;

    .loading {
      color: ${({ theme }) => theme.colors.subtext1};
    }

    .comment-item {
      .meta {
        font-size: 0.85rem;
        color: ${({ theme }) => theme.colors.subtext1};
        margin-bottom: 0.25rem;
        display: flex;
        gap: 0.5rem;
        align-items: center;

        .author {
          font-weight: 600;
          color: ${({ theme }) => theme.colors.text};
        }
      }
      .body {
        font-size: 1rem;
        line-height: 1.6;
        color: ${({ theme }) => theme.colors.text};
        white-space: pre-wrap;
      }
    }
  }
`
