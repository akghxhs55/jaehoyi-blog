import styled from "@emotion/styled"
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
        {isPost && (
          <>
            <LikeButton slug={post.slug} />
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
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06);
  margin: 0 auto;
  > article {
    margin: 0 auto;
    max-width: 50rem;
  }
`
