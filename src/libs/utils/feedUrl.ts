type FeedQuery = Record<string, string | string[] | undefined>

const isTerm = (value: FeedQuery[string]): value is string =>
  typeof value === "string" && value.trim().length > 0

const takeFeedPath = (query: FeedQuery) => {
  // Each pre-rendered route covers one term; anything else stays in the query.
  const { category, tag } = query
  delete query.category

  const hasTagList = Array.isArray(tag) && tag.length > 0
  if (!isTerm(tag) && !hasTagList) delete query.tag

  if (isTerm(category)) return `/category/${encodeURIComponent(category)}`

  if (isTerm(tag)) {
    delete query.tag
    return `/tag/${encodeURIComponent(tag)}`
  }

  return ""
}

/**
 * Builds the canonical URL of a feed from its query: the term moves into the
 * path, and every other parameter (search, order, tag mode...) is kept.
 */
export const getFeedHref = (input: FeedQuery, page = 1) => {
  const query = { ...input }
  delete query.page

  const feedPath = takeFeedPath(query)
  const path = `${feedPath}${page > 1 ? `/page/${page}` : ""}` || "/"

  const search = Object.entries(query).flatMap(([key, value]) =>
    [value ?? []].flat().map((item) => `${key}=${encodeURIComponent(item)}`)
  )

  return search.length > 0 ? `${path}?${search.join("&")}` : path
}
