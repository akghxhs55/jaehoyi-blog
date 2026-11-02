import { useRouter } from "next/router"
import { useEffect, useState } from "react"
import { firstParam } from "src/libs/utils"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { parsePage } from "src/libs/utils/pagination"
import { TagMode } from "src/types"

const TAG_MODE_STORAGE_KEY = "feed_tag_mode"

const parseTagMode = (value: string | string[] | null | undefined) => {
  const mode = firstParam(value)
  return mode === "and" || mode === "or" ? mode : undefined
}

/** The tag mode of the feed: from the URL, else the visitor's last choice. */
const useTagMode = () => {
  const router = useRouter()
  const queryTagMode = parseTagMode(router.query.tagMode)
  const [tagMode, setTagMode] = useState<TagMode>(queryTagMode ?? "and")

  // Follow changes to the tagMode query param. Comparing with the previous query
  // value (not tagMode) keeps toggleTagMode's update while router.push is pending.
  const [prevQueryTagMode, setPrevQueryTagMode] = useState(queryTagMode)
  if (queryTagMode !== prevQueryTagMode) {
    setPrevQueryTagMode(queryTagMode)
    if (queryTagMode) setTagMode(queryTagMode)
  }

  useEffect(() => {
    if (!router.isReady || queryTagMode) return

    const stored = parseTagMode(localStorage.getItem(TAG_MODE_STORAGE_KEY))
    if (!stored) return

    const page = parsePage(router.query.page) ?? 1
    router.replace(
      getFeedHref({ ...router.query, tagMode: stored }, page),
      undefined,
      { shallow: true }
    )
  }, [queryTagMode, router])

  const toggleTagMode = () => {
    const nextMode = tagMode === "and" ? "or" : "and"
    setTagMode(nextMode)
    localStorage.setItem(TAG_MODE_STORAGE_KEY, nextMode)
    router.push(getFeedHref({ ...router.query, tagMode: nextMode }))
  }

  return [tagMode, toggleTagMode] as const
}

export default useTagMode
