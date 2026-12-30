import styled from "@emotion/styled"
import Link from "next/link"

type Props = {
  children: string
}

const Tag: React.FC<Props> = ({ children }) => {
  return (
    <StyledWrapper
      href={`/tag/${encodeURIComponent(children)}`}
      prefetch={false}
    >
      {children}
    </StyledWrapper>
  )
}

export default Tag

const StyledWrapper = styled(Link)`
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  border-radius: 50px;
  font-size: 0.75rem;
  line-height: 1rem;
  font-weight: 400;
  color: ${({ theme }) => theme.colors.text};
  background-color: ${({ theme }) => theme.colors.mantle};
  cursor: pointer;
  overflow-wrap: anywhere;
  &:hover {
    text-decoration: underline;
  }
`
