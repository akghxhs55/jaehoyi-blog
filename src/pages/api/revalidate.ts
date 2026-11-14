import { NextApiRequest, NextApiResponse } from "next"
import { clearPostsCache, clearRecordMapCache, getPosts } from "src/apis"
import { getTotalPages } from "src/libs/utils/pagination"
import {
  detailPostFilter,
  filterPosts,
  getAllSelectItemsFromPosts,
} from "src/libs/utils/notion"
import { TPosts } from "src/types"

// Post pages call Notion on regeneration, so limit concurrent revalidations.
const revalidateConcurrency = 5

const revalidatePaths = async (res: NextApiResponse, paths: string[]) => {
  for (let i = 0; i < paths.length; i += revalidateConcurrency) {
    await Promise.all(
      paths
        .slice(i, i + revalidateConcurrency)
        .map((targetPath) => res.revalidate(targetPath))
    )
  }
}

const getPagePaths = (basePath: string, itemCount: number) =>
  Array.from(
    { length: getTotalPages(itemCount) },
    (_, index) => `${basePath}/page/${index + 1}`
  )

const getTermPaths = (
  prefix: "tag" | "category",
  counts: Record<string, number>
) =>
  Object.entries(counts).flatMap(([term, count]) => {
    const basePath = `/${prefix}/${encodeURIComponent(term)}`
    return [basePath, ...getPagePaths(basePath, count)]
  })

const getAllPaths = (visiblePosts: TPosts, detailPosts: TPosts) => [
  ...new Set([
    "/",
    ...getPagePaths("", visiblePosts.length),
    ...getTermPaths("tag", getAllSelectItemsFromPosts("tags", visiblePosts)),
    ...getTermPaths(
      "category",
      getAllSelectItemsFromPosts("category", visiblePosts)
    ),
    ...detailPosts.map((post) => `/${encodeURIComponent(post.slug)}`),
    "/sitemap.xml",
    "/feed.xml",
  ]),
]

// for all path revalidate, https://<your-site.com>/api/revalidate?secret=<token>
// for specific path revalidate, https://<your-site.com>/api/revalidate?secret=<token>&path=<path>
// example, https://<your-site.com>/api/revalidate?secret=이것은_키&path=feed
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { secret, path } = req.query
  const token = process.env.TOKEN_FOR_REVALIDATE
  if (!token || secret !== token) {
    return res.status(401).json({ message: "Invalid token" })
  }

  try {
    await clearPostsCache()
    const posts = await getPosts()
    const detailPosts = filterPosts(posts, detailPostFilter)

    if (path && typeof path === "string") {
      const targetPath = path.startsWith("/") ? path : `/${path}`
      const targetSlug = targetPath.replace(/^\/+/, "").split("?")[0]
      const targetPost = detailPosts.find((post) => post.slug === targetSlug)
      if (targetPost) await clearRecordMapCache(targetPost.id)

      await res.revalidate(targetPath)
    } else {
      await Promise.all(detailPosts.map((post) => clearRecordMapCache(post.id)))
      await revalidatePaths(res, getAllPaths(filterPosts(posts), detailPosts))
    }

    res.json({ revalidated: true })
  } catch (err) {
    console.error("Error revalidating", err)
    return res.status(500).send("Error revalidating")
  }
}
