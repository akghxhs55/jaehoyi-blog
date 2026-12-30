/** @jsxImportSource react */
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { CONFIG } from "site.config"
import { getPosts } from "src/apis"
import { detailPostFilter, filterPosts } from "src/libs/utils/notion"

// Limit cards to published content. Don't pass emoji to the external emoji loader.
function label(text: string, limit: number) {
  const clean = text
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]/gu, "")
    .trim()
  const chars = Array.from(clean)
  return chars.length > limit ? chars.slice(0, limit).join("") + "…" : clean
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")
  const post = slug
    ? filterPosts(await getPosts(), detailPostFilter).find(
        (item) => item.slug === slug
      )
    : undefined
  if (slug && !post) return new Response(null, { status: 404 })
  const title = post ? label(post.title, 66) : CONFIG.blog.title
  const iconSize = post ? 120 : 82
  const [font, logo] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/pretendard/share.woff")),
    readFile(join(process.cwd(), "public/android-chrome-192x192.png")),
  ])
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#eff1f5",
        color: "#4c4f69",
        padding: "68px 80px",
        display: "flex",
        flexDirection: "column",
        justifyContent: post ? "center" : "space-between",
        alignItems: post ? "center" : "stretch",
        fontFamily: "Pretendard",
        fontWeight: 700,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/png;base64,${logo.toString("base64")}`}
          alt=""
          width={iconSize}
          height={iconSize}
          style={post ? { marginBottom: 32 } : { marginRight: 20 }}
        />
        {!post && CONFIG.profile.name}
      </div>
      <div
        style={{
          display: "flex",
          textAlign: post ? "center" : "left",
          fontSize: title.length > 44 ? 50 : title.length > 23 ? 64 : 82,
          lineHeight: 1.2,
          letterSpacing: "-2px",
          wordBreak: "break-all",
        }}
      >
        {title}
      </div>
      {!post && (
        <div style={{ display: "flex", fontSize: 28, color: "#7145ba" }}>
          {new URL(CONFIG.link).hostname}
        </div>
      )}
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Pretendard", data: font, weight: 700 }],
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
        "X-Robots-Tag": "noindex",
      },
    }
  )
}
