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
    <StyledWrapper>
      <div className="top">
        <div className="top-inner">
          <span className="label">
            <Emoji>🏷️</Emoji> Tags
          </span>
          <button
            type="button"
            aria-label={
              tagMode === "and"
                ? "Match all tags. Switch to any tag"
                : "Match any tag. Switch to all tags"
            }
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
            aria-current={selectedTags.includes(tag) ? "true" : undefined}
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
    display: block;
    padding: 0.25rem;
    margin-bottom: 0.25rem;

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
      font-size: 0.82rem;
      cursor: pointer;
      background-color: ${({ theme }) => theme.colors.surface0};
      color: ${({ theme }) => theme.colors.text};
      transition:
        background-color 0.15s ease,
        color 0.15s ease,
        border-color 0.15s ease,
        opacity 0.15s ease;
      min-height: 32px;

      &:hover {
        background-color: ${({ theme }) => theme.colors.surface1};
        border-color: ${({ theme }) => theme.colors.surface2};
        color: ${({ theme }) => theme.colors.text};
      }
    }
  }

  .list {
    display: flex;
    margin-bottom: 0.75rem;
    padding: 4px;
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
      @media (pointer: coarse) {
        padding-block: 0.9rem;
      }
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
