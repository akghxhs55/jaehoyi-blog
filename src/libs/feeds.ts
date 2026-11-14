import RSS from "rss"
import { CONFIG } from "site.config"
import {
  getPostDate,
  getPostModifiedDate,
  getTopSelectItems,
} from "src/libs/utils/notion"
import { getTotalPages } from "src/libs/utils/pagination"
import { TPosts } from "src/types"

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

type SitemapUrl = {
  loc: string
  lastmod?: string
}

/** When the newest change to any of the posts happened, if there are posts. */
const getLatestModified = (posts: TPosts) => {
  if (posts.length === 0) return undefined

  const latest = Math.max(
    ...posts.map((post) => new Date(getPostModifiedDate(post)).getTime())
  )
  return new Date(latest).toISOString()
}

const getTermUrls = (
  kind: "tag" | "category",
  key: "tags" | "category",
  posts: TPosts
): SitemapUrl[] =>
  getTopSelectItems(key, posts).map((term) => ({
    loc: `${CONFIG.link}/${kind}/${encodeURIComponent(term)}`,
    lastmod: getLatestModified(
      posts.filter((post) => post[key]?.includes(term))
    ),
  }))

export function createSitemapXml(posts: TPosts) {
  const lastmod = getLatestModified(posts)
  const listPages = Math.min(5, getTotalPages(posts.length))

  const urls: SitemapUrl[] = [
    { loc: CONFIG.link, lastmod },
    // The first list page is the home page, which is its canonical URL.
    ...Array.from({ length: Math.max(0, listPages - 1) }, (_, index) => ({
      loc: `${CONFIG.link}/page/${index + 2}`,
      lastmod,
    })),
    ...getTermUrls("tag", "tags", posts),
    ...getTermUrls("category", "category", posts),
    ...posts.map((post) => ({
      loc: encodeURI(`${CONFIG.link}/${post.slug}`),
      lastmod: new Date(getPostModifiedDate(post)).toISOString(),
    })),
  ]

  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls
      .map(
        (url) =>
          `\n  <url>` +
          `\n    <loc>${escapeXml(url.loc)}</loc>` +
          (url.lastmod
            ? `\n    <lastmod>${escapeXml(url.lastmod)}</lastmod>`
            : "") +
          `\n  </url>`
      )
      .join("") +
    `\n</urlset>`
  )
}

export function createRssXml(posts: TPosts) {
  const feed = new RSS({
    title: CONFIG.blog.title,
    description: CONFIG.blog.description,
    site_url: CONFIG.link,
    feed_url: `${CONFIG.link}/feed.xml`,
    language: CONFIG.lang,
    pubDate: new Date(getLatestModified(posts) ?? Date.now()),
  })

  for (const post of posts) {
    const url = `${CONFIG.link}/${encodeURIComponent(post.slug)}`

    feed.item({
      title: post.title,
      description: post.summary || CONFIG.blog.description,
      url,
      guid: url,
      date: new Date(getPostDate(post)),
      author: CONFIG.profile.name,
    })
  }

  return feed.xml({ indent: true })
}
