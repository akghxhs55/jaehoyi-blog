import styled from "@emotion/styled"
import { PostDetail as PostDetailData } from "src/types"
import useMermaidEffect from "./hooks/useMermaidEffect"
import PageDetail from "./PageDetail"
import PostDetail from "./PostDetail"

type Props = {
  post: PostDetailData
}

const Detail: React.FC<Props> = ({ post }) => {
  useMermaidEffect(post.id, post.recordMap)

  const type = post.type[0]

  return (
    <StyledWrapper data-type={type}>
      {type === "Page" ? <PageDetail post={post} /> : <PostDetail post={post} />}
    </StyledWrapper>
  )
}

export default Detail

const StyledWrapper = styled.div`
  padding: 2rem 0;

  &[data-type="Paper"] {
    padding: 40px 0;
  }
  /** Reference: https://github.com/chriskempson/tomorrow-theme **/
  code[class*="language-mermaid"],
  pre[class*="language-mermaid"] {
    background-color: ${({ theme }) => theme.colors.gray5};
  }
`
