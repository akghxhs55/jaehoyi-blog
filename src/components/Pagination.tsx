import styled from "@emotion/styled"
import Link from "next/link"
import { useRouter } from "next/router"
import { getFeedHref } from "src/libs/utils/feedUrl"

const MAX_VISIBLE_PAGES = 5

type Props = {
  totalPages: number
  currentPage: number
}

/** A sliding window of page numbers, centered on the current page when possible. */
const getVisiblePages = (currentPage: number, totalPages: number) => {
  const count = Math.min(MAX_VISIBLE_PAGES, totalPages)
  const centeredStart = currentPage - Math.floor(count / 2)
  const start = Math.max(1, Math.min(centeredStart, totalPages - count + 1))

  return Array.from({ length: count }, (_, index) => start + index)
}

const Pagination = ({ totalPages, currentPage }: Props) => {
  const router = useRouter()

  const getPageLink = (page: number) => getFeedHref(router.query, page)
  const pages = getVisiblePages(currentPage, totalPages)

  const isFirstPage = currentPage === 1
  const isLastPage = currentPage === totalPages

  const renderMove = (
    disabled: boolean,
    href: string,
    label: string,
    iconPath: string
  ) => {
    const content = (
      <>
        <svg
          className="icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d={iconPath} fill="currentColor" />
        </svg>
        <span className="sr-only">{label}</span>
      </>
    )

    if (disabled) {
      return (
        <span
          className="move"
          aria-disabled="true"
          aria-label={label}
          title={label}
        >
          {content}
        </span>
      )
    }

    return (
      <Link className="move" href={href} aria-label={label} title={label}>
        {content}
      </Link>
    )
  }

  return (
    <StyledWrapper>
      <div className="bar" role="navigation" aria-label="Pagination">
        {renderMove(
          isFirstPage,
          getPageLink(1),
          "First page",
          "M11.5 12L18 5.5v13L11.5 12zM6 12l6.5-6.5v13L6 12z"
        )}

        {renderMove(
          isFirstPage,
          getPageLink(currentPage - 1),
          "Previous page",
          "M9.5 12L16 5.5v13L9.5 12z"
        )}

        {/* Page Numbers */}
        <div className="page-numbers">
          {pages.map((page) => (
            <Link
              key={page}
              href={getPageLink(page)}
              className="page-number"
              data-active={currentPage === page}
              aria-current={currentPage === page ? "page" : undefined}
            >
              {page}
            </Link>
          ))}
        </div>

        {renderMove(
          isLastPage,
          getPageLink(currentPage + 1),
          "Next page",
          "M14.5 12L8 5.5v13L14.5 12z"
        )}

        {renderMove(
          isLastPage,
          getPageLink(totalPages),
          "Last page",
          "M12.5 12L6 5.5v13L12.5 12zM18 12l-6.5-6.5v13L18 12z"
        )}
      </div>

      {/* Total pages indicator (placed below the buttons) */}
      <span
        className="total"
        aria-label={`Page ${currentPage} of ${totalPages} total pages`}
      >
        Page {currentPage} / {totalPages}
      </span>
    </StyledWrapper>
  )
}

export default Pagination

const StyledWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 2rem 0;
  gap: 0.5rem;
  max-width: 100%;

  .bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    max-width: 100%;
    flex-wrap: nowrap;
    overflow: hidden; /* keep single row without horizontal scroll */
  }

  .move {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 1px solid ${({ theme }) => theme.colors.surface1};
    border-radius: 8px;
    cursor: pointer;
    background-color: ${({ theme }) => theme.colors.base};
    color: ${({ theme }) => theme.colors.subtext1};
    box-sizing: border-box;
    text-decoration: none;
    transition:
      background-color 120ms ease,
      border-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;
    flex: 0 0 auto; /* prevent shrinking within scroll container */

    &:hover:not([aria-disabled="true"]) {
      background-color: ${({ theme }) => theme.colors.surface0};
      border-color: ${({ theme }) => theme.colors.overlay0};
    }
    &:focus-visible {
      outline: 2px solid ${({ theme }) => theme.colors.mauve};
      outline-offset: 2px;
    }
    &[aria-disabled="true"] {
      color: ${({ theme }) => theme.colors.overlay0};
      cursor: default;
      opacity: 0.6;
    }

    .icon {
      width: 18px;
      height: 18px;
      display: block;
      flex: 0 0 auto;
    }
  }

  .page-number {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-width: 40px;
    height: 40px;
    padding: 0 12px;
    border: 1px solid ${({ theme }) => theme.colors.surface1};
    border-radius: 8px;
    cursor: pointer;
    background-color: ${({ theme }) => theme.colors.base};
    font-size: 0.95rem;
    color: ${({ theme }) => theme.colors.subtext1};
    box-sizing: border-box;
    font-variant-numeric: tabular-nums;
    -moz-font-feature-settings: "tnum";
    -webkit-font-feature-settings: "tnum";
    font-feature-settings: "tnum";
    transition:
      background-color 120ms ease,
      border-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;
    flex: 0 0 auto; /* prevent shrinking within scroll container */
    text-decoration: none;

    &:hover {
      border-color: ${({ theme }) => theme.colors.overlay0};
      background-color: ${({ theme }) => theme.colors.surface0};
    }
    &:focus-visible {
      outline: 2px solid ${({ theme }) => theme.colors.mauve};
      outline-offset: 2px;
    }
    &[data-active="true"] {
      font-weight: 700;
      color: ${({ theme }) => theme.colors.base};
      background-color: ${({ theme }) => theme.colors.mauve};
      border-color: ${({ theme }) => theme.colors.mauve};
    }
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .total {
    color: ${({ theme }) => theme.colors.subtext1};
    font-size: 0.9rem;
    line-height: 1;
    user-select: none;
    white-space: nowrap;
    text-align: center;
    margin-top: 0.25rem;
    display: block;
  }

  .page-numbers {
    display: flex;
    flex-wrap: nowrap;
    gap: 0.5rem;
    max-width: max-content;
  }

  @media (max-width: 480px) {
    gap: 0.375rem;

    .bar {
      gap: 0.375rem;
    }

    .move {
      width: 36px;
      height: 44px;

      .icon {
        width: 16px;
        height: 16px;
      }
    }

    .page-number {
      min-width: 36px;
      height: 44px;
      font-size: 0.9rem;
      padding: 0 10px;
    }

    .page-numbers {
      gap: 0.375rem;
    }
  }
`
