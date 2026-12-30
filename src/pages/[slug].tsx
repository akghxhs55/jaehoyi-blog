import { QueryClient, dehydrate } from "@tanstack/react-query"
import { GetStaticPaths, GetStaticProps } from "next"
import { CONFIG } from "site.config"
import { getPosts, getRecordMap } from "src/apis"
import MetaConfig from "src/components/MetaConfig"
import { queryKey } from "src/constants/queryKey"
import usePostQuery from "src/hooks/usePostQuery"
import { firstParam } from "src/libs/utils"
import {
  detailPostFilter,
  filterPosts,
  getPostDate,
  getPostModifiedDate,
  toIsoDate,
} from "src/libs/utils/notion"
import { getRecordMapExcerpt } from "src/libs/utils/notion/getRecordMapExcerpt"
import { getNotionThumbnailUrl } from "src/libs/utils/notion/notionImageUrl"
import { pruneRecordMap } from "src/libs/utils/notion/pruneRecordMap"
import Detail from "src/routes/Detail"
import CustomError from "src/routes/Error"
import { notFoundResult } from "src/routes/Feed/feedData"
import { TPost } from "src/types"

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = filterPosts(await getPosts(), detailPostFilter)

  return {
    paths: posts.map((post) => `/${post.slug}`),
    fallback: "blocking",
  }
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const slug = firstParam(params?.slug)
  if (!slug) return notFoundResult

  const posts = filterPosts(await getPosts(), detailPostFilter)
  const post = posts.find((candidate) => candidate.slug === slug)
  if (!post) return notFoundResult

  const recordMap = pruneRecordMap(await getRecordMap(post.id), post.id)
  const excerpt = post.summary || getRecordMapExcerpt(recordMap, post.id)

  const related = filterPosts(posts)
    .filter((other) => other.id !== post.id)
    .map((other) => ({
      other,
      score:
        (other.tags?.filter((tag) => post.tags?.includes(tag)).length ?? 0) *
          2 +
        Number(
          other.category?.some((name) => post.category?.includes(name)) ?? false
        ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ other }) => ({ title: other.title, slug: other.slug }))

  const queryClient = new QueryClient()
  await queryClient.prefetchQuery({
    queryKey: queryKey.post(slug),
    queryFn: async () => ({ ...post, excerpt, recordMap, related }),
  })

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
    },
    revalidate: CONFIG.revalidateTime,
  }
}

const getShareImage = (post: TPost) => {
  if (post.thumbnail) {
    return getNotionThumbnailUrl(post.thumbnail, post.id, {
      baseUrl: CONFIG.link,
    })
  }

  return undefined
}

const DetailPage = () => {
  const post = usePostQuery()

  if (!post) return <CustomError />

  return (
    <>
      <MetaConfig
        title={post.title}
        documentTitle={`${post.title} | ${CONFIG.blog.title}`}
        date={toIsoDate(getPostDate(post))}
        modifiedDate={toIsoDate(getPostModifiedDate(post))}
        image={getShareImage(post)}
        description={post.summary || post.excerpt || CONFIG.blog.description}
        type={post.type[0]}
        tags={post.tags}
        // Category pages only list posts shown in the feed.
        category={post.status[0] === "Public" ? post.category?.[0] : undefined}
        url={`${CONFIG.link}/${post.slug}`}
      />
      <Detail post={post} />
    </>
  )
}

export default DetailPage
