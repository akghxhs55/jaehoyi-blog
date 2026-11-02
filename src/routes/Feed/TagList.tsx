import styled from "@emotion/styled"
import Link from "next/link"
import { useRouter } from "next/router"
import { Emoji } from "src/components/Emoji"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { TagMode } from "src/types"
import { parseSelectedTags } from "./filterFeedPosts"

type Props = {
  allTags: string[]
  tagMode: TagMode
  onToggleTagMode: () => void
}

const TagList: React.FC<Props> = ({ allTags, tagMode, onToggleTagMode }) => {
  const router = useRouter()
  const selectedTags = parseSelectedTags(router.query.tag)

  const getTagHref = (tag: string) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter((selected) => selected !== tag)
      : [...selectedTags, tag]

    return getFeedHref({
      ...router.query,
      // A single tag has its own page; several stay in the query.
      tag: nextTags.length === 1 ? nextTags[0] : nextTags,
    })
  }

  return (
    <StyledWrapper data-has-selected={selectedTags.length > 0}>
      <div className="top">
        <div className="top-inner">
          <span className="label">
            <Emoji>🏷️</Emoji> Tags
          </span>
          <button
            type="button"
            className="tag-mode-toggle"
            onClick={onToggleTagMode}
          >
            {tagMode === "and" ? "AND" : "OR"}
          </button>
        </div>
      </div>
      <div className="list">
        {allTags.map((tag) => (
          <Link
            key={tag}
            href={getTagHref(tag)}
            prefetch={false}
            data-active={selectedTags.includes(tag)}
          >
            {tag}
          </Link>
        ))}
      </div>
    </StyledWrapper>
  )
}

export default TagList

const StyledWrapper = styled.div`
  .top {
    display: none;
    padding: 0.25rem;
    margin-bottom: 0.75rem;

    @media (min-width: 1024px) {
      display: block;
    }

    .top-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .label {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }

    .tag-mode-toggle {
      padding: 0.1rem 0.55rem;
      border-radius: 999px;
      border: 1px solid ${({ theme }) => theme.colors.surface1};
      font-size: 0.7rem;
      cursor: pointer;
      background-color: ${({ theme }) => theme.colors.surface0};
      color: ${({ theme }) => theme.colors.subtext1};
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease,
        opacity 0.15s ease;
      opacity: 0.5;

      /* 태그가 하나라도 선택된 경우 더 또렷하게 */
      [data-has-selected="true"] & {
        opacity: 1;
      }

      &:hover {
        background-color: ${({ theme }) => theme.colors.surface1};
        border-color: ${({ theme }) => theme.colors.surface2};
        color: ${({ theme }) => theme.colors.text};
      }
    }
  }

  .list {
    display: flex;
    margin-bottom: 1.5rem;
    gap: 0.25rem;
    overflow: scroll;

    scrollbar-width: none;
    -ms-overflow-style: none;
    ::-webkit-scrollbar {
      width: 0;
      height: 0;
    }

    @media (min-width: 1024px) {
      display: block;
    }

    a {
      display: block;
      padding: 0.25rem;
      padding-left: 1rem;
      padding-right: 1rem;
      margin-top: 0.25rem;
      margin-bottom: 0.25rem;
      border-radius: 0.75rem;
      font-size: 0.875rem;
      line-height: 1.25rem;
      color: ${({ theme }) => theme.colors.subtext1};
      flex-shrink: 0;
      cursor: pointer;

      :hover {
        background-color: ${({ theme }) => theme.colors.surface0};
      }
      &[data-active="true"] {
        color: ${({ theme }) => theme.colors.base};
        background-color: ${({ theme }) => theme.colors.mauve};

        :hover {
          background-color: ${({ theme }) => theme.colors.mauve};
        }
      }
    }
  }
`
