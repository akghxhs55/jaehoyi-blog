import CategorySelect from "./CategorySelect"
import OrderButtons from "./OrderButtons"
import styled from "@emotion/styled"

type Props = {
  categories: Record<string, number>
}

const FeedHeader: React.FC<Props> = ({ categories }) => {
  return (
    <StyledWrapper>
      <CategorySelect categories={categories} />
      <OrderButtons />
    </StyledWrapper>
  )
}

export default FeedHeader

const StyledWrapper = styled.div`
  display: flex;
  margin-bottom: 1rem;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid ${({ theme }) => theme.colors.surface1};
`
