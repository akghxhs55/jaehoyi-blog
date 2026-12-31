import { GetStaticPropsResult } from "next"
import { CONFIG } from "site.config"
import { withThumbnails } from "src/apis/notion-client/imagePreviews"
import { getPosts } from "src/apis"
import { firstParam } from "src/libs/utils"
import {
  filterPosts,
  getAllSelectItemsFromPosts,
  getTopSelectItems,
} from "src/libs/utils/notion"
import { parsePage } from "src/libs/utils/pagination"
import { getFeedSlice, FeedSlice } from "./feedSlice"
import { DEFAULT_CATEGORY } from "src/constants"

export type FeedTermKind = "tag" | "category"

export type FeedPageProps = FeedSlice & {
  allTags: string[]
  categories: Record<string, number>
}
export type TermFeedPageProps = FeedPageProps

type RouteParams = NodeJS.Dict<string | string[]>

const POST_KEYS = { tag: "tags", category: "category" } as const

export const notFoundResult = {
  notFound: true,
  revalidate: CONFIG.revalidateTime,
} as const

const loadVisiblePosts = async () => {
  const posts = filterPosts(await getPosts())

  return {
    posts,
    metadata: {
      categories: {
        [DEFAULT_CATEGORY]: posts.length,
        ...getAllSelectItemsFromPosts("category", posts),
      },
      allTags: Array.from(new Set(posts.flatMap((post) => post.tags ?? []))),
    },
  }
}

export const getHomeFeedProps = () => getListFeedProps({ page: "1" })

export const getListFeedProps = async (
  params?: RouteParams
): Promise<GetStaticPropsResult<FeedPageProps>> => {
  const page = parsePage(params?.page)
  if (page === null) return notFoundResult
  const { posts, metadata } = await loadVisiblePosts()
  const slice = getFeedSlice(posts, { page: String(page) })
  if (page > slice.totalPages) return notFoundResult
  return {
    props: { ...(await withThumbnails(slice)), ...metadata },
    revalidate: CONFIG.revalidateTime,
  }
}

export const getTermFeedProps = async <Kind extends FeedTermKind>(
  kind: Kind,
  params?: RouteParams
): Promise<GetStaticPropsResult<TermFeedPageProps & Record<Kind, string>>> => {
  const term = firstParam(params?.[kind])
  const currentPage = params?.page === undefined ? 1 : parsePage(params.page)
  if (term === undefined || currentPage === null) return notFoundResult

  const { posts: visiblePosts, metadata } = await loadVisiblePosts()
  const posts = visiblePosts.filter((post) =>
    post[POST_KEYS[kind]]?.includes(term)
  )
  const slice = getFeedSlice(posts, { page: String(currentPage) })
  if (!posts.length || currentPage > slice.totalPages) return notFoundResult

  return {
    props: {
      ...(await withThumbnails(slice)),
      ...metadata,
      [kind]: term,
    } as TermFeedPageProps & Record<Kind, string>,
    revalidate: CONFIG.revalidateTime,
  }
}

/** Pre-renders the most used terms; the rest are generated on first request. */
export const getTermFeedPaths = async (
  kind: FeedTermKind,
  extraParams: Record<string, string> = {}
) => {
  const posts = filterPosts(await getPosts())

  return {
    paths: getTopSelectItems(POST_KEYS[kind], posts).map((term) => ({
      params: { [kind]: term, ...extraParams },
    })),
    fallback: "blocking" as const,
  }
}
