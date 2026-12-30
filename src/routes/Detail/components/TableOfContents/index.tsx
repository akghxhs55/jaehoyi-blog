import { FC, useEffect, useMemo, useState } from "react"
import styled from "@emotion/styled"
import { ExtendedRecordMap, PageBlock } from "notion-types"
import { getBlockValue, getPageTableOfContents } from "notion-utils"

type Props = {
  pageId: string
  recordMap: ExtendedRecordMap
}

const HEADER_HEIGHT = 56
const VISIBLE_VIEWPORT_QUERY = "(min-width: 1280px)"

const getHeading = (id: string) =>
  document.querySelector<HTMLElement>(`.notion-block-${id.replace(/-/g, "")}`)

const TableOfContents: FC<Props> = ({ pageId, recordMap }) => {
  const [activeId, setActiveId] = useState("")

  const toc = useMemo(() => {
    const page = getBlockValue(recordMap.block[pageId])
    return page?.type === "page"
      ? getPageTableOfContents(page as PageBlock, recordMap)
      : []
  }, [pageId, recordMap])

  useEffect(() => {
    if (toc.length === 0) return

    const handleScroll = () => {
      let currentId = ""
      for (const entry of toc) {
        const top = getHeading(entry.id)?.getBoundingClientRect().top
        if (top === undefined) continue
        if (top > HEADER_HEIGHT + 20) break
        currentId = entry.id
      }
      setActiveId(currentId)
    }

    const viewport = window.matchMedia(VISIBLE_VIEWPORT_QUERY)

    const syncScrollListener = () => {
      window.removeEventListener("scroll", handleScroll)
      if (!viewport.matches) return

      handleScroll()
      window.addEventListener("scroll", handleScroll, { passive: true })
    }

    syncScrollListener()
    viewport.addEventListener("change", syncScrollListener)

    return () => {
      viewport.removeEventListener("change", syncScrollListener)
      window.removeEventListener("scroll", handleScroll)
    }
  }, [toc])

  const handleClick = (id: string) => {
    const heading = getHeading(id)
    if (!heading) return

    const top =
      heading.getBoundingClientRect().top + window.scrollY - HEADER_HEIGHT - 12
    window.scrollTo({
      top,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    })
  }

  if (toc.length === 0) return null

  return (
    <StyledWrapper>
      <nav aria-label="Table of contents">
        {toc.map((entry) => (
          <StyledItem
            key={entry.id}
            type="button"
            indent={entry.indentLevel}
            aria-current={activeId === entry.id ? "location" : undefined}
            active={activeId === entry.id}
            onClick={() => handleClick(entry.id)}
          >
            {entry.text}
          </StyledItem>
        ))}
      </nav>
    </StyledWrapper>
  )
}

export default TableOfContents

const StyledWrapper = styled.aside`
  position: fixed;
  top: calc(56px + 5rem);
  left: calc(50% + 32rem + 1rem);
  width: min(200px, calc(50vw - 34rem));
  padding: 5px;
  text-align: left;
  max-height: calc(100vh - 56px - 6rem);
  overflow-y: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: 1279px) {
    display: none;
  }
`

const StyledItem = styled.button<{ indent: number; active: boolean }>`
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: 4px 0 4px ${({ indent }) => 8 + indent * 12}px;
  font-size: 0.9rem;
  text-align: left;
  overflow-wrap: anywhere;
  line-height: 1.5;
  cursor: pointer;
  color: ${({ active, theme }) =>
    active ? theme.colors.mauve : theme.colors.subtext1};
  font-weight: ${({ active }) => (active ? 500 : 400)};
  transition: color 0.15s;
  border-left: 2px solid
    ${({ active, theme }) => (active ? theme.colors.mauve : "transparent")};

  &:hover {
    color: ${({ theme }) => theme.colors.mauve};
  }
`
