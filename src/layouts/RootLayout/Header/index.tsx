import styled from "@emotion/styled"
import { useRouter } from "next/router"
import usePostQuery from "src/hooks/usePostQuery"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { zIndexes } from "src/styles/zIndexes"
import Logo from "./Logo"
import NavBar from "./NavBar"
import ThemeToggle from "./ThemeToggle"

const Header: React.FC = () => {
  const router = useRouter()
  const post = usePostQuery()
  const title = router.pathname === "/[slug]" ? post?.title : undefined

  const handleSearchSubmit: React.FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    const q = new FormData(event.currentTarget).get("q")?.toString().trim()
    router.push(getFeedHref({ q: q || undefined }))
  }

  return (
    <StyledWrapper>
      <div className="container">
        <Logo />
        {title && (
          <div className="title" title={title}>
            {title}
          </div>
        )}
        <div className="nav">
          <form className="search" role="search" onSubmit={handleSearchSubmit}>
            <input name="q" type="search" placeholder="Search..." aria-label="Search posts" />
          </form>
          <ThemeToggle />
          <NavBar />
        </div>
      </div>
    </StyledWrapper>
  )
}

export default Header

const StyledWrapper = styled.div`
  z-index: ${zIndexes.header};
  position: sticky;
  top: 0;
  backdrop-filter: saturate(180%) blur(8px);
  background-color: ${({ theme }) => theme.scheme === 'light' ? 'rgba(255,255,255,0.7)' : 'rgba(22,22,22,0.5)'};
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray6};
  
  .container {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 0.75rem;
    padding-left: 1rem;
    padding-right: 1rem;
    align-items: center;
    width: 100%;
    max-width: 1120px;
    margin: 0 auto;
    > .title {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: ${({ theme }) => theme.colors.gray11};
      font-size: 0.95rem;
      text-align: center;
    }
    > .nav {
      grid-column: 3;
      display: flex;
      gap: 0.5rem;
      align-items: center;
      justify-content: flex-end;
    }
    .search {
      display: none;
    }
    @media (min-width: 1024px) {
      .search {
        display: block;
      }
      .search input {
        height: 28px;
        border-radius: 9999px;
        padding: 0 10px;
        background: ${({ theme }) => theme.colors.gray4};
        border: 1px solid ${({ theme }) => theme.colors.gray6};
        color: ${({ theme }) => theme.colors.gray12};
        font-size: 0.9rem;
        outline: none;
        width: 180px;
      }
    }
  }
`
