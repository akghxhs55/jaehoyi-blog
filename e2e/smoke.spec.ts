import { expect, Page, test as base } from "@playwright/test"

import {
  CATEGORY,
  CODE_TEXT,
  DETAIL_SLUG,
  DEV_TAG,
  GAME_TAG,
  SPOILER_TEXT,
} from "./fixtures"

const test = base.extend<{ pageErrors: void }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))

      await use()

      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

const postCards = (page: Page) => page.locator(".mid article")
const tagLink = (page: Page, tag: string) =>
  page.locator(".lt .list a", { hasText: tag })
const tagMode = (page: Page) => page.locator(".lt .tag-mode-toggle")

const expectUrl = (page: Page, expected: string) =>
  expect
    .poll(() => {
      const url = new URL(page.url())
      return decodeURIComponent(url.pathname + url.search).replace(/\+/g, " ")
    })
    .toBe(expected)

test.describe("feed", () => {
  test("lists public posts and paginates", async ({ page }) => {
    await page.goto("/")

    await expect(postCards(page)).toHaveCount(5)
    await expect(page.getByText("Page 1 / 2")).toBeVisible()

    await page.getByRole("link", { name: "Next page" }).click()

    await expectUrl(page, "/page/2")
    await expect(postCards(page)).toHaveCount(2)
    await expect(page.getByText("Page 2 / 2")).toBeVisible()
  })

  test("only excludes search results from indexing", async ({ request }) => {
    const home = await request.get("/")
    expect(home.headers()["x-robots-tag"]).toBeUndefined()
    expect(home.headers()["content-security-policy"]).toContain("object-src 'none'")
    expect(home.headers()["x-powered-by"]).toBeUndefined()
    const results = await request.get("/?q=building")
    expect(results.headers()["x-robots-tag"]).toBe("noindex, follow")
  })

  test("searches posts", async ({ page }) => {
    await page.goto("/")

    const search = page.getByRole("searchbox", { name: "Search posts" })
    await expect(search).toHaveAttribute("placeholder", "Search Posts...")
    await expect(page.getByRole("search").locator("label")).toHaveCount(0)
    await search.fill("building")
    await search.press("Enter")

    await expectUrl(page, "/?q=building")
    await expect(page.getByRole("status")).toContainText("1 result")
    await expect(postCards(page)).toHaveCount(1)
    await expect(postCards(page)).toContainText("Building this blog")
  })

  test("selects tags with AND and OR modes", async ({ page }) => {
    await page.goto("/")

    await tagLink(page, DEV_TAG).click()
    await expectUrl(page, `/tag/${DEV_TAG}`)
    await expect(postCards(page)).toHaveCount(2)

    await tagLink(page, GAME_TAG).click()
    await expectUrl(page, `/?tag=${DEV_TAG}&tag=${GAME_TAG}`)
    await expect(postCards(page)).toHaveCount(1)

    await tagMode(page).click()
    await expectUrl(page, `/?tag=${DEV_TAG}&tag=${GAME_TAG}&tagMode=or`)
    await expect(postCards(page)).toHaveCount(3)

    await page.reload()
    await expect(tagMode(page)).toHaveText("OR")
    await expect(postCards(page)).toHaveCount(3)
    await expect(tagLink(page, DEV_TAG)).toHaveAttribute("data-active", "true")
    await expect(tagLink(page, GAME_TAG)).toHaveAttribute("data-active", "true")

    await tagLink(page, GAME_TAG).click()
    await expectUrl(page, `/tag/${DEV_TAG}?tagMode=or`)

    await tagLink(page, DEV_TAG).click()
    await expectUrl(page, "/?tagMode=or")
    await expect(postCards(page)).toHaveCount(5)
  })

  test("keeps the selected tags while searching", async ({ page }) => {
    await page.goto(`/?tag=${DEV_TAG}&tag=${GAME_TAG}`)
    await expect(postCards(page)).toHaveCount(1)

    const search = page.getByRole("searchbox", { name: "Search posts" })
    await search.fill("nothing matches this")
    await page.getByRole("button", { name: "Search", exact: true }).click()

    await expect(page.getByText("No posts found")).toBeVisible()
    await expect(tagLink(page, DEV_TAG)).toHaveAttribute("data-active", "true")
    await expect(tagLink(page, GAME_TAG)).toHaveAttribute("data-active", "true")

    await page.getByRole("button", { name: "Clear search" }).click()
    await expectUrl(page, `/?tag=${DEV_TAG}&tag=${GAME_TAG}`)
    await expect(search).toHaveValue("")
    await expect(postCards(page)).toHaveCount(1)
  })

  test("keeps the page when restoring the saved tag mode", async ({ page }) => {
    await page.goto("/")
    await tagMode(page).click()
    await expectUrl(page, "/?tagMode=or")

    await page.goto("/page/2")

    await expectUrl(page, "/page/2?tagMode=or")
    await expect(tagMode(page)).toHaveText("OR")
    await expect(page.getByText("Page 2 / 2")).toBeVisible()
  })

  test("opens a category from a post card", async ({ page }) => {
    await page.goto("/")

    await postCards(page).getByRole("link", { name: CATEGORY }).click()

    await expectUrl(page, `/category/${CATEGORY}`)
  })

  test("filters by category", async ({ page }) => {
    await page.goto("/")

    const categories = page.getByRole("button", { name: "All", exact: true })
    await categories.click()
    await expect(categories).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("Escape")
    await expect(categories).toHaveAttribute("aria-expanded", "false")
    await expect(categories).toBeFocused()
    await categories.click()
    await page.locator(".item", { hasText: CATEGORY }).click()

    await expectUrl(page, `/category/${CATEGORY}`)
    await expect(postCards(page)).toHaveCount(1)
  })

  test("keeps keyboard shortcuts to content and tag links accessible", async ({ page }) => {
    await page.goto("/")
    const skip = page.getByRole("link", { name: "Skip to content" })
    await skip.focus()
    await skip.press("Enter")
    await expect(page.locator("main")).toBeFocused()
    const tag = postCards(page).first().getByRole("link", { name: DEV_TAG })
    await expect(tag).toHaveAttribute("href", `/tag/${encodeURIComponent(DEV_TAG)}`)
  })

  test("opens a post from its card", async ({ page }) => {
    await page.goto("/")

    await postCards(page).first().click()

    await expectUrl(page, `/${DETAIL_SLUG}`)
    await expect(
      page.getByRole("heading", { name: "Building this blog" })
    ).toBeVisible()
  })
})

test.describe("routing", () => {
  for (const url of [
    `/?tag=${encodeURIComponent(DEV_TAG)}`,
    `/?tag=${encodeURIComponent(DEV_TAG)}&tag=${encodeURIComponent(GAME_TAG)}`,
    `/?category=${encodeURIComponent(CATEGORY)}`,
  ]) {
    test(`serves ${decodeURIComponent(url)}`, async ({ request }) => {
      const response = await request.get(url, { maxRedirects: 0 })

      expect(response.status()).toBe(200)
    })
  }

  test("redirects legacy page queries", async ({ request }) => {
    const response = await request.get("/?page=2", { maxRedirects: 0 })

    expect(response.status()).toBe(308)
    expect(response.headers().location).toContain("/page/2")
  })

  test("shows documents hidden from the feed", async ({ page }) => {
    await page.goto("/?q=Fixture post 8")
    await expect(page.getByText("No posts found")).toBeVisible()

    const response = await page.goto("/detail-only")

    expect(response?.status()).toBe(200)
    await expect(page.getByText("Body of Fixture post 8")).toBeVisible()
  })

  test("hides private and unknown documents", async ({ request }) => {
    expect((await request.get("/draft")).status()).toBe(404)
    expect((await request.get("/no-such-post")).status()).toBe(404)
    expect((await request.get("/tag/unknown")).status()).toBe(404)
  })

  test("sends security headers", async ({ request }) => {
    const headers = (await request.get("/")).headers()

    expect(headers["x-frame-options"]).toBe("DENY")
    expect(headers["x-content-type-options"]).toBe("nosniff")
  })

  test("serves the sitemap and the RSS feed", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml")
    expect(sitemap.headers()["content-type"]).toContain("application/xml")
    expect(await sitemap.text()).toContain(`/${DETAIL_SLUG}</loc>`)

    const feed = await request.get("/feed.xml")
    expect(feed.headers()["content-type"]).toContain("application/rss+xml")
    expect(await feed.text()).toContain("Building this blog")
  })

  test("refuses revalidation without a token", async ({ request }) => {
    expect((await request.get("/api/revalidate")).status()).toBe(401)
  })
})

test.describe("post detail", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto(`/${DETAIL_SLUG}`)
    await expect(page.getByText("Body of Building this blog")).toBeVisible()
  })

  test("highlights and copies code", async ({ page }) => {
    const code = page.locator("pre.notion-code.language-javascript")

    await expect(code.locator("span.token").first()).toBeVisible()
    await expect(code).toContainText(CODE_TEXT)

    await code.hover()
    const copy = code.locator(".notion-code-copy-button")
    await copy.click()

    await expect(copy).toHaveAttribute("data-copied", "true")
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      CODE_TEXT
    )
  })

  test("draws mermaid diagrams in both color schemes", async ({ page }) => {
    const diagram = page.locator("pre.language-mermaid svg")
    await expect(diagram).toBeVisible()

    await page.getByRole("button", { name: "Switch to dark mode" }).click()
    await expect(
      page.getByRole("button", { name: "Switch to light mode" })
    ).toBeVisible()
    await expect(diagram).toBeVisible()
    await expect(diagram).toContainText("Finish")
  })

  test("reveals spoilers with the mouse and the keyboard", async ({ page }) => {
    const spoiler = page.locator(".notion-spoiler", { hasText: SPOILER_TEXT })

    await expect(spoiler).toHaveAttribute("aria-expanded", "false")

    await spoiler.click()
    await expect(spoiler).toHaveAttribute("aria-expanded", "true")

    await spoiler.press("Enter")
    await expect(spoiler).toHaveAttribute("aria-expanded", "false")
  })

  test("navigates with the table of contents", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 300 })

    const entry = page.locator("aside nav button", { hasText: "Second section" })
    await entry.click()

    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0)
  })

  test("navigates older and newer posts in publication order", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Post navigation" })
    await expect(nav.getByText("Next post")).toHaveCount(0)
    await nav.getByText("Previous post").click()
    await expectUrl(page, "/post-2")
    await expect(nav.locator('[rel="prev"]')).toHaveAttribute("href", "/post-3")
    await nav.getByText("Next post").click()
    await expectUrl(page, "/post-1")
  })

  test("links to related public posts", async ({ page }) => {
    const related = page.getByRole("navigation", { name: "Related posts" })
    await expect(related.getByRole("link")).toHaveCount(1)
    await related.getByRole("link", { name: /Game engines/ }).click()
    await expectUrl(page, "/post-3")
  })

  test("likes a post and remembers it", async ({ page }) => {
    const button = page.getByRole("button", { name: /like this post/i })
    await expect(button).toHaveAccessibleName("0 likes. Like this post")
    await expect(button).toHaveText("0")
    await button.click()

    await expect(button).toHaveAttribute("aria-pressed", "true")
    await expect(button).toHaveAccessibleName("1 like. Unlike this post")
    await expect(button).toHaveText("1")
    // The pressed state is optimistic. Wait for the save before reloading.
    await expect(button).toBeEnabled()

    await page.reload()
    await expect(button).toHaveAccessibleName("1 like. Unlike this post")
    await button.click()
    await expect(button).toHaveAttribute("aria-pressed", "false")
    await expect(button).toHaveAccessibleName("0 likes. Like this post")
    await expect(button).toHaveText("0")
    await expect(button).toBeEnabled()
  })

  test("posts a comment as plain text", async ({ page }) => {
    await page.getByPlaceholder("Name (optional)").fill("<b>Reader</b>")
    await page.getByPlaceholder("Leave a comment...").fill("<i>Nice</i> post")
    await page.getByRole("button", { name: "Post Comment" }).click()

    const comment = page.locator(".comment-item").first()
    await expect(comment.locator(".author")).toHaveText("Reader")
    await expect(comment.locator(".body")).toHaveText("<i>Nice</i> post")
    await expect(page.getByPlaceholder("Leave a comment...")).toHaveValue("")
  })
})

test("switches and remembers the color scheme", async ({ page }) => {
  await page.goto("/")

  const sun = page.getByRole("button", { name: "Switch to dark mode" })
  const moon = page.getByRole("button", { name: "Switch to light mode" })
  await expect(sun.locator("svg")).toBeVisible()
  await sun.click()
  await expect(moon.locator("svg")).toBeVisible()

  await page.reload()
  await expect(moon.locator("svg")).toBeVisible()
})
