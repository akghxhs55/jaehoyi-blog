import styled from "@emotion/styled"
import Link from "next/link"

const Footer: React.FC = () => (
  <StyledWrapper>
    <Link href="/">← 글 목록</Link>
    <button
      type="button"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        })
      }
    >
      ↑ 맨 위로
    </button>
  </StyledWrapper>
)

export default Footer

const StyledWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.subtext1};
  a,
  button {
    margin-top: 0.5rem;
    cursor: pointer;

    :hover {
      color: ${({ theme }) => theme.colors.text};
    }
  }
`
