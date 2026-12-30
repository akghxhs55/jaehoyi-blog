import dynamic from "next/dynamic"
import Link from "next/link"
import { ExtendedRecordMap } from "notion-types"
import {
  FC,
  MouseEvent,
  TransitionEvent,
  useEffect,
  useMemo,
  useRef,
} from "react"
import useScheme from "src/hooks/useScheme"
import { getCodeLanguages } from "src/libs/utils/notion/getCodeLanguages"
import {
  createNotionImageUrlMapper,
  getImagePreviews,
} from "src/libs/utils/notion/notionImageUrl"
import {
  enhanceNotionDom,
  markScrollableCodeBlocks,
  showOriginalInZoom,
} from "./enhanceNotionDom"
import NotionImage from "./NotionImage"
import { StyledWrapper } from "./styles"

// Only pages rendered from Notion need these, unlike the feed.
import "katex/dist/katex.min.css"
import "react-notion-x/src/styles.css"

const OBSERVER_DEBOUNCE_MS = 80
const ZOOM_OPENED_EVENT = "medium-zoom:opened"

const _NotionRenderer = dynamic(
  () => import("react-notion-x").then((m) => m.NotionRenderer),
  { ssr: true }
)

const Code = dynamic(
  () =>
    import("react-notion-x/build/third-party/code").then(async (m) => m.Code),
  { ssr: false }
)

const Collection = dynamic(
  () =>
    import("react-notion-x/build/third-party/collection").then(
      (m) => m.Collection
    ),
  { ssr: false }
)
const Equation = dynamic(
  () =>
    import("react-notion-x/build/third-party/equation").then((m) => m.Equation),
  { ssr: false }
)
const Pdf = dynamic(
  () => import("react-notion-x/build/third-party/pdf").then((m) => m.Pdf),
  { ssr: false }
)
const Modal = dynamic(
  () => import("react-notion-x/build/third-party/modal").then((m) => m.Modal),
  { ssr: false }
)

const COMPONENTS = {
  Code,
  Collection,
  Equation,
  Modal,
  Pdf,
  nextImage: NotionImage,
  nextLink: Link,
}

const mapPageUrl = (id: string) =>
  `https://www.notion.so/${id.replace(/-/g, "")}`

/** Shows the copied state as soon as a code block's copy button is pressed. */
const markCodeCopied = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return

  const button = event.target.closest<HTMLElement>(".notion-code-copy-button")
  if (button) {
    button.dataset.copied = "true"
    setTimeout(() => {
      delete button.dataset.copied
    }, 1800)
  }
}

/** Resets the copied state once the copy button has faded out. */
const resetCodeCopied = (event: TransitionEvent) => {
  const { target, propertyName } = event

  if (
    !(target instanceof HTMLElement) ||
    propertyName !== "opacity" ||
    !target.matches(".notion-code-copy") ||
    target.closest(".notion-code")?.matches(":hover") ||
    window.getComputedStyle(target).opacity !== "0"
  ) {
    return
  }

  const button = target.querySelector<HTMLElement>(".notion-code-copy-button")
  if (button) delete button.dataset.copied
}

type Props = {
  pageId: string
  recordMap: ExtendedRecordMap
}

const NotionRenderer: FC<Props> = ({ pageId, recordMap }) => {
  const [scheme] = useScheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapImageUrl = useMemo(
    () => createNotionImageUrlMapper(pageId, recordMap.signed_urls),
    [pageId, recordMap]
  )
  const recordMapWithPreviews = useMemo(
    () => ({
      ...recordMap,
      preview_images: getImagePreviews(recordMap, mapImageUrl),
    }),
    [mapImageUrl, recordMap]
  )
  const hasCode = useMemo(
    () => getCodeLanguages(recordMap).size > 0,
    [recordMap]
  )

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const observeOptions = { childList: true, subtree: true }
    let debounceTimer: ReturnType<typeof setTimeout> | undefined
    let highlightCode: ((root: HTMLElement) => void) | undefined
    let isCanceled = false

    const enhance = () => {
      // Disconnect to avoid reacting to our own DOM changes
      observer.disconnect()
      highlightCode?.(root)
      enhanceNotionDom(root)
      observer.observe(root, observeOptions)
    }

    // react-notion-x loads code, equations and more after the first render
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(enhance, OBSERVER_DEBOUNCE_MS)
    })

    const handleResize = () => markScrollableCodeBlocks(root)

    enhance()
    window.addEventListener("resize", handleResize)
    // The event does not bubble, so catch it on its way down to the image.
    root.addEventListener(ZOOM_OPENED_EVENT, showOriginalInZoom, true)

    if (hasCode) {
      import("./highlightCode")
        .then((module) => {
          if (isCanceled) return

          highlightCode = module.highlightCode
          enhance()
        })
        .catch((error) => console.warn(error))
    }

    return () => {
      isCanceled = true
      clearTimeout(debounceTimer)
      observer.disconnect()
      window.removeEventListener("resize", handleResize)
      root.removeEventListener(ZOOM_OPENED_EVENT, showOriginalInZoom, true)
    }
  }, [hasCode, recordMap])

  return (
    <StyledWrapper
      ref={containerRef}
      onClickCapture={markCodeCopied}
      onTransitionEndCapture={resetCodeCopied}
    >
      <_NotionRenderer
        darkMode={scheme === "dark"}
        recordMap={recordMapWithPreviews}
        components={COMPONENTS}
        mapImageUrl={mapImageUrl}
        mapPageUrl={mapPageUrl}
        forceCustomImages
        previewImages
      />
    </StyledWrapper>
  )
}

export default NotionRenderer
