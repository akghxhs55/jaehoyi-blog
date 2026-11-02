import { GetStaticPropsResult } from "next"
import { CONFIG } from "site.config"
import { getPosts } from "src/apis"
import { firstParam } from "src/libs/utils"
import {
  filterPosts,
  getTopSelectItems,
} from "src/libs/utils/notion"
import { parsePage } from "src/libs/utils/pagination"
import { TPost } from "src/types"

export type FeedTermKind = "tag" | "category"

export type FeedPageProps = {
  posts: TPost[]
  allTags: string[]
}

export type TermFeedPageProps = FeedPageProps & {
  currentPage: number
  categoryPosts: TPost[]
}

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
    allTags: Array.from(new Set(posts.flatMap((post) => post.tags ?? []))),
  }
}

export const getHomeFeedProps = async (): Promise<
  GetStaticPropsResult<FeedPageProps>
> => ({
  props: await loadVisiblePosts(),
  revalidate: CONFIG.revalidateTime,
})

/** Paginates on the client, so any page number is served with every post. */
export const getListFeedProps = async (
  params?: RouteParams
): Promise<GetStaticPropsResult<FeedPageProps & { currentPage: number }>> => {
  const currentPage = parsePage(params?.page)
  if (currentPage === null) return notFoundResult

  return {
    props: { ...(await loadVisiblePosts()), currentPage },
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

  const { posts: visiblePosts, allTags } = await loadVisiblePosts()
  const posts = visiblePosts.filter((post) =>
    post[POST_KEYS[kind]]?.includes(term)
  )
  if (posts.length === 0) return notFoundResult

  return {
    props: {
      posts,
      currentPage,
      allTags,
      categoryPosts: visiblePosts,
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
