import styled from "@emotion/styled"
import Link from "next/link"

const LINKS = [{ name: "About", to: "/about" }]

const NavBar: React.FC = () => (
  <StyledWrapper>
    <ul>
      {LINKS.map((link) => (
        <li key={link.to}>
          <Link href={link.to} prefetch={false}>{link.name}</Link>
        </li>
      ))}
    </ul>
  </StyledWrapper>
)

export default NavBar

const StyledWrapper = styled.div`
  flex-shrink: 0;
  ul {
    display: flex;
    flex-direction: row;
    li {
      display: block;
      margin-left: 1rem;
      color: ${({ theme }) => theme.colors.subtext1};
      line-height: 1;
    }
  }
`
