import { NextApiRequest, NextApiResponse } from "next"
import { clearPostsCache, clearRecordMapCache, getPosts } from "../../apis"
import { detailPostFilter, filterPosts } from "src/libs/utils/notion"
import { CONFIG } from "site.config"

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
    const visiblePosts = filterPosts(posts)
    const detailPosts = filterPosts(posts, detailPostFilter)

    if (path && typeof path === "string") {
      const targetPath = path.startsWith("/") ? path : `/${path}`
      const targetSlug = targetPath.replace(/^\/+/, "").split("?")[0]
      const targetPost = detailPosts.find((row) => row.slug === targetSlug)
      if (targetPost) await clearRecordMapCache(targetPost.id)

      await res.revalidate(targetPath)
    } else {
      const paths = new Set<string>(["/"])
      const postsPerPage = Math.max(1, Number(CONFIG.postsPerPage || 10))
      const totalPages = Math.max(1, Math.ceil(visiblePosts.length / postsPerPage))
      const tagCounts = new Map<string, number>()
      const categoryCounts = new Map<string, number>()

      for (let page = 1; page <= totalPages; page++) {
        paths.add(`/page/${page}`)
      }

      for (const row of visiblePosts) {
        for (const tag of row.tags || []) {
          paths.add(`/tag/${encodeURIComponent(tag)}`)
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
        }

        for (const category of row.category || []) {
          paths.add(`/category/${encodeURIComponent(category)}`)
          categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1)
        }
      }

      for (const [tag, count] of tagCounts) {
        const tagPages = Math.ceil(count / postsPerPage)
        for (let page = 1; page <= tagPages; page++) {
          paths.add(`/tag/${encodeURIComponent(tag)}/page/${page}`)
        }
      }

      for (const [category, count] of categoryCounts) {
        const categoryPages = Math.ceil(count / postsPerPage)
        for (let page = 1; page <= categoryPages; page++) {
          paths.add(`/category/${encodeURIComponent(category)}/page/${page}`)
        }
      }

      for (const row of detailPosts) {
        paths.add(`/${encodeURIComponent(row.slug)}`)
      }

      await Promise.all(detailPosts.map((row) => clearRecordMapCache(row.id)))
      await revalidatePaths(res, Array.from(paths))
    }

    res.json({ revalidated: true })
  } catch (err) {
    console.error("Error revalidating", err)
    return res.status(500).send("Error revalidating")
  }
}
