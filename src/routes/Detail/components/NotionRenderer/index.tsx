import { NotionRenderer as ArticleBlocks } from "react-notion-x"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ExtendedRecordMap } from "notion-types"
import { FC, useEffect, useMemo, useRef } from "react"
import useScheme from "src/hooks/useScheme"
import { getBlockValue } from "notion-utils"
import Code from "./Code"
import {
  createNotionImageUrlMapper,
  getImagePreviews,
} from "src/libs/utils/notion/notionImageUrl"
import { enhanceNotionDom, showOriginalInZoom } from "./enhanceNotionDom"
import NotionImage, { LeadImage } from "./NotionImage"
import { StyledWrapper } from "./styles"

// Only pages rendered from Notion need these, unlike the feed.
import "katex/dist/katex.min.css"
import "react-notion-x/src/styles.css"

const OBSERVER_DEBOUNCE_MS = 80
const ZOOM_OPENED_EVENT = "medium-zoom:opened"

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
  // Only prioritize an opening image. A screenshot far down a long post stays lazy.
  const page = getBlockValue(recordMap.block[pageId])
  const firstId = page?.content?.[0]
  const first = firstId && getBlockValue(recordMap.block[firstId])
  const lead = first && first.type === "image" ? first.id : undefined

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const observeOptions = { childList: true, subtree: true }
    let debounceTimer: ReturnType<typeof setTimeout> | undefined

    const enhance = () => {
      // Disconnect to avoid reacting to our own DOM changes
      observer.disconnect()
      enhanceNotionDom(root)
      observer.observe(root, observeOptions)
    }

    // react-notion-x loads equations and more after the first render
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(enhance, OBSERVER_DEBOUNCE_MS)
    })

    enhance()
    // The event does not bubble, so catch it on its way down to the image.
    root.addEventListener(ZOOM_OPENED_EVENT, showOriginalInZoom, true)

    return () => {
      clearTimeout(debounceTimer)
      observer.disconnect()
      root.removeEventListener(ZOOM_OPENED_EVENT, showOriginalInZoom, true)
    }
  }, [recordMap])

  return (
    <StyledWrapper ref={containerRef}>
      <LeadImage.Provider value={lead}>
        <ArticleBlocks
          darkMode={scheme === "dark"}
          recordMap={recordMapWithPreviews}
          components={COMPONENTS}
          mapImageUrl={mapImageUrl}
          mapPageUrl={mapPageUrl}
          forceCustomImages
          previewImages
        />
      </LeadImage.Provider>
    </StyledWrapper>
  )
}

export default NotionRenderer
