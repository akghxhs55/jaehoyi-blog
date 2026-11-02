import RSS from "rss"
import { getPostDate, getTopSelectItems } from "src/libs/utils/notion"
import { getTotalPages } from "src/libs/utils/pagination"
import { TPosts } from "src/types"
import { CONFIG } from "../site.config.js"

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
  lastmod: string
  priority: string
}

const toLastmod = (date: string | number) => new Date(date).toISOString()

export function createSitemapXml(posts: TPosts) {
  const lastmod = toLastmod(posts[0] ? getPostDate(posts[0]) : Date.now())
  const listPages = Math.min(5, getTotalPages(posts.length))

  const urls: SitemapUrl[] = [
    { loc: CONFIG.link, lastmod, priority: "1.0" },
    ...Array.from({ length: listPages }, (_, index) => ({
      loc: `${CONFIG.link}/page/${index + 1}`,
      lastmod,
      priority: "0.6",
    })),
    ...getTopSelectItems("tags", posts).map((tag) => ({
      loc: `${CONFIG.link}/tag/${encodeURIComponent(tag)}`,
      lastmod,
      priority: "0.5",
    })),
    ...getTopSelectItems("category", posts).map((category) => ({
      loc: `${CONFIG.link}/category/${encodeURIComponent(category)}`,
      lastmod,
      priority: "0.5",
    })),
    ...posts.map((post) => ({
      loc: encodeURI(`${CONFIG.link}/${post.slug}`),
      lastmod: toLastmod(getPostDate(post)),
      priority: "0.7",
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
          `\n    <lastmod>${escapeXml(url.lastmod)}</lastmod>` +
          `\n    <changefreq>daily</changefreq>` +
          `\n    <priority>${url.priority}</priority>` +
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
    pubDate: new Date(),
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
