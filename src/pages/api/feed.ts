import type { NextApiRequest, NextApiResponse } from "next"
import { withThumbnails } from "src/apis/notion-client/imagePreviews"
import { getPosts } from "src/apis"
import { filterPosts } from "src/libs/utils/notion"
import { getFeedSlice } from "src/routes/Feed/feedSlice"

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET")
    return res.status(405).end()
  }
  res.setHeader("Cache-Control", "private, no-store")
  res.setHeader("X-Robots-Tag", "noindex")
  const posts = filterPosts(await getPosts())
  return res.json(await withThumbnails(getFeedSlice(posts, req.query), true))
}
