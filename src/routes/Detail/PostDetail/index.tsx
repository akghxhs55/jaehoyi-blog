import styled from "@emotion/styled"
import Link from "next/link"
import ReadingProgress from "./ReadingProgress"
import Category from "src/components/Category"
import { surfaceColor } from "src/styles"
import { PostDetail as PostDetailData } from "src/types"
import NotionRenderer from "../components/NotionRenderer"
import TableOfContents from "../components/TableOfContents"
import CommentBox from "./CommentBox"
import LikeButton from "./LikeButton"
import Footer from "./PostFooter"
import PostHeader from "./PostHeader"

type Props = {
  post: PostDetailData
}

const PostDetail: React.FC<Props> = ({ post }) => {
  const category = post.category?.[0]
  const isPost = post.type[0] === "Post"

  return (
    <StyledWrapper>
      <article>
        <div>
          <ReadingProgress />
          {category && (
            <div css={{ marginBottom: "0.5rem" }}>
              <Category readOnly={post.status[0] === "PublicOnDetail"}>
                {category}
              </Category>
            </div>
          )}
          {isPost && <PostHeader data={post} />}
          <div>
            <NotionRenderer pageId={post.id} recordMap={post.recordMap} />
          </div>
        </div>
        {isPost && (
          <>
            <LikeButton slug={post.slug} />
            {post.related && post.related.length > 0 && (
              <nav aria-label="관련 글">
                <h2>함께 읽을 글</h2>
                {post.related.map(({ slug, title }) => (
                  <Link key={slug} href={`/${slug}`} prefetch={false}>
                    {title}
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </nav>
            )}
            <Footer />
            <CommentBox postId={post.id} />
          </>
        )}
      </article>
      <TableOfContents pageId={post.id} recordMap={post.recordMap} />
    </StyledWrapper>
  )
}

export default PostDetail

const StyledWrapper = styled.div`
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-top: 3rem;
  padding-bottom: 3rem;
  border-radius: 1.5rem;
  max-width: 62rem;
  background-color: ${surfaceColor};
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06);
  margin: 0 auto;
  @media (max-width: 600px) {
    padding: 1.5rem 1.1rem;
  }
  > article > nav {
    margin: 1.5rem 0;
    padding: 1.25rem;
    border-radius: 1rem;
    background: ${({ theme }) => theme.colors.mantle};
    h2 {
      font-weight: 700;
      margin-bottom: 0.5rem;
    }
    a {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.75rem 0;
      border-top: 1px solid ${({ theme }) => theme.colors.surface0};
      overflow-wrap: anywhere;
    }
    a:hover {
      text-decoration: underline;
    }
  }
  > article {
    margin: 0 auto;
    max-width: 50rem;
  }
`
