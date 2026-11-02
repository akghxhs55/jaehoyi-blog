import fs from 'fs';
import path from 'path';
import { getPosts } from "src/apis/notion-client/getPosts";
import { filterPosts } from "src/libs/utils/notion";
import { createRssXml, createSitemapXml } from "./feeds";

async function generateRssFeed() {
  const posts = filterPosts(await getPosts());

  fs.writeFileSync(path.resolve("./public/feed.xml"), createRssXml(posts));
  fs.writeFileSync(path.resolve("./public/sitemap.xml"), createSitemapXml(posts));
}

generateRssFeed();
