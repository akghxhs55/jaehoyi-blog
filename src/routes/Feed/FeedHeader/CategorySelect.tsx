import styled from "@emotion/styled"
import Link from "next/link"
import { useRouter } from "next/router"
import { MdExpandMore } from "react-icons/md"
import { DEFAULT_CATEGORY } from "src/constants"
import useDropdown from "src/hooks/useDropdown"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { getAllSelectItemsFromPosts } from "src/libs/utils/notion"
import { TPost } from "src/types"

type Props = {
  posts: TPost[]
}

const CategorySelect: React.FC<Props> = ({ posts }) => {
  const router = useRouter()
  const [dropdownRef, opened, handleOpen] = useDropdown()

  const categories = {
    [DEFAULT_CATEGORY]: posts.length,
    ...getAllSelectItemsFromPosts("category", posts),
  }
  const currentCategory = `${router.query.category || DEFAULT_CATEGORY}`

  const getCategoryHref = (category: string) =>
    getFeedHref({
      ...router.query,
      category: category === DEFAULT_CATEGORY ? undefined : category,
    })

  return (
    <StyledWrapper>
      <div ref={dropdownRef}>
        <button
          type="button"
          className="wrapper"
          aria-expanded={opened}
          onClick={handleOpen}
        >
          {currentCategory === DEFAULT_CATEGORY ? "전체 글" : currentCategory}{" "}
          <MdExpandMore />
        </button>
      </div>
      {opened && (
        <div className="content">
          {Object.entries(categories).map(([category, count]) => (
            <Link
              key={category}
              className="item"
              href={getCategoryHref(category)}
              prefetch={false}
            >
              {`${category === DEFAULT_CATEGORY ? "전체 글" : category} (${count})`}
            </Link>
          ))}
        </div>
      )}
    </StyledWrapper>
  )
}

export default CategorySelect

const StyledWrapper = styled.div`
  position: relative;
  .wrapper {
    display: flex;
    margin-top: 0.5rem;
    margin-bottom: 0.5rem;
    gap: 0.25rem;
    align-items: center;
    font-size: 1.25rem;
    line-height: 1.75rem;
    font-weight: 700;
    cursor: pointer;
  }
  > .content {
    position: absolute;
    z-index: 40;
    padding: 0.25rem;
    border-radius: 0.75rem;
    background-color: ${({ theme }) => theme.colors.base};
    color: ${({ theme }) => theme.colors.subtext1};
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
    > .item {
      display: block;
      padding: 0.25rem;
      padding-left: 0.5rem;
      padding-right: 0.5rem;
      border-radius: 0.75rem;
      font-size: 0.875rem;
      line-height: 1.25rem;
      white-space: nowrap;
      cursor: pointer;

      :hover {
        background-color: ${({ theme }) => theme.colors.surface0};
      }
    }
  }
`
