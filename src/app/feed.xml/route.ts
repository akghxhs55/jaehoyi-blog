import { getPosts } from "src/apis"
import { createRssXml } from "src/libs/feeds"
import { filterPosts } from "src/libs/utils/notion"

// Built once and regenerated in the background like the pages, so readers
// never wait on Notion and a failed regeneration keeps the previous feed.
export const dynamic = "force-static"
// Next.js only reads a literal here: keep it equal to CONFIG.revalidateTime.
export const revalidate = 21600

export async function GET() {
  const posts = filterPosts(await getPosts())

  return new Response(createRssXml(posts), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
