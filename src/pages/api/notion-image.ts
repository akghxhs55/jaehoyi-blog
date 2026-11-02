import type { NextApiRequest, NextApiResponse } from "next"

import {
  fetchNotionImageBody,
  getNotionImageCacheControl,
  getSignedImageUrl,
  isAllowedNotionImageUrl,
  isValidNotionFileSource,
  notionIdPattern,
} from "src/apis/notion-client/notionImage"
import { firstParam } from "src/libs/utils"

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET")
    return res.status(405).json({ error: "Method not allowed" })
  }

  const pageId = firstParam(req.query.pageId)
  const blockId = firstParam(req.query.blockId)
  const signedUrl = firstParam(req.query.signedUrl)
  const source = firstParam(req.query.source)
  const optimize = firstParam(req.query.optimize)

  if (
    !pageId ||
    !blockId ||
    !notionIdPattern.test(pageId) ||
    !notionIdPattern.test(blockId)
  ) {
    return res.status(400).json({ error: "Invalid Notion image identifiers" })
  }

  if (
    (signedUrl && !isAllowedNotionImageUrl(signedUrl)) ||
    (source && !isValidNotionFileSource(source)) ||
    (optimize && optimize !== "1")
  ) {
    return res.status(400).json({ error: "Invalid Notion image source" })
  }

  try {
    const resolvedUrl = await getSignedImageUrl(pageId, blockId, {
      signedUrl,
      source,
    })

    if (!resolvedUrl || !isAllowedNotionImageUrl(resolvedUrl)) {
      return res.status(404).json({ error: "Notion image not found" })
    }

    res.setHeader("Cache-Control", getNotionImageCacheControl(resolvedUrl))

    if (optimize === "1") {
      const image = await fetchNotionImageBody(resolvedUrl)
      if (!image) {
        return res.status(502).json({ error: "Unable to load Notion image" })
      }

      res.setHeader("Content-Type", image.contentType)
      res.setHeader("Content-Length", image.body.byteLength)
      return res.status(200).send(Buffer.from(image.body))
    }

    return res.redirect(307, resolvedUrl)
  } catch {
    return res.status(502).json({ error: "Unable to load Notion image" })
  }
}
