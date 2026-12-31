import { QueryClient, dehydrate } from "@tanstack/react-query"
import { GetStaticPaths, GetStaticProps } from "next"
import { CONFIG } from "site.config"
import { articlePreviews } from "src/apis/notion-client/imagePreviews"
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
import { getPostLinks } from "src/libs/utils/postLinks"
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
  recordMap.preview_images = await articlePreviews(post.id, recordMap)
  const excerpt = post.summary || getRecordMapExcerpt(recordMap, post.id)

  const links = getPostLinks(post, posts)

  const queryClient = new QueryClient()
  await queryClient.prefetchQuery({
    queryKey: queryKey.post(slug),
    queryFn: async () => ({ ...post, excerpt, recordMap, ...links }),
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
        slug={post.slug}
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
