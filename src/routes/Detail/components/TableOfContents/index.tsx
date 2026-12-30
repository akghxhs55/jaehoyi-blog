import { FC, useEffect, useMemo, useRef, useState } from "react"
import { FiList, FiX } from "react-icons/fi"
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
  const panel = useRef<HTMLDialogElement>(null)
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
      if (viewport.matches) panel.current?.close()

      if (viewport.matches || panel.current?.open) {
        handleScroll()
        window.addEventListener("scroll", handleScroll, { passive: true })
      }
    }

    const dialog = panel.current
    dialog?.addEventListener("toggle", syncScrollListener)
    syncScrollListener()
    viewport.addEventListener("change", syncScrollListener)

    return () => {
      dialog?.removeEventListener("toggle", syncScrollListener)
      viewport.removeEventListener("change", syncScrollListener)
      window.removeEventListener("scroll", handleScroll)
    }
  }, [toc])

  const handleClick = (id: string) => {
    panel.current?.close()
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

  const links = (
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
  )
  return (
    <>
      <StyledWrapper>{links}</StyledWrapper>
      <Mobile>
        <button
          className="open"
          aria-label="Open table of contents"
          aria-haspopup="dialog"
          onClick={() => panel.current?.showModal()}
        >
          <FiList size={22} aria-hidden="true" />
        </button>
        <dialog
          aria-labelledby="contents-heading"
          ref={panel}
          onClick={(event) => {
            if (event.target === event.currentTarget) panel.current?.close()
          }}
        >
          <section>
            <header>
              <h2 id="contents-heading">Contents</h2>
              <button
                type="button"
                aria-label="Close table of contents"
                onClick={() => panel.current?.close()}
              >
                <FiX size={22} />
              </button>
            </header>
            {links}
          </section>
        </dialog>
      </Mobile>
    </>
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

const Mobile = styled.div`
  @media (min-width: 1280px) {
    display: none;
  }
  button {
    min-height: 44px;
  }
  .open,
  header button {
    display: grid;
    place-items: center;
    width: 44px;
    border-radius: 50%;
  }
  .open {
    position: fixed;
    right: 1rem;
    bottom: calc(1.25rem + env(safe-area-inset-bottom));
    background: ${({ theme }) => theme.colors.text};
    color: ${({ theme }) => theme.colors.base};
    z-index: 29;
    box-shadow: 0 3px 12px #0003;
  }
  dialog {
    margin: auto auto 0;
    width: min(100%, 34rem);
    max-width: 100%;
    padding: 0;
    border: 0;
    border-radius: 1.4rem 1.4rem 0 0;
    background: ${({ theme }) => theme.colors.base};
    color: inherit;
  }
  dialog::backdrop {
    background: #11111b80;
  }
  section {
    padding: 1rem 1.4rem calc(1rem + env(safe-area-inset-bottom));
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid ${({ theme }) => theme.colors.surface0};
    margin-bottom: 0.5rem;
  }
  h2 {
    font-size: 1.2rem;
    font-weight: 700;
  }
  nav {
    max-height: 55dvh;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 4px;
  }
  nav button {
    font-size: 1rem;
  }
`
