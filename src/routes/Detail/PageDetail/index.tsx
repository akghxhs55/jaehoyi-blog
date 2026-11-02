import styled from "@emotion/styled"
import { PostDetail } from "src/types"
import NotionRenderer from "../components/NotionRenderer"

type Props = {
  post: PostDetail
}

const PageDetail: React.FC<Props> = ({ post }) => (
  <StyledWrapper>
    <NotionRenderer pageId={post.id} recordMap={post.recordMap} />
  </StyledWrapper>
)

export default PageDetail

const StyledWrapper = styled.div`
  margin: 0 auto;
  max-width: 56rem;
`
