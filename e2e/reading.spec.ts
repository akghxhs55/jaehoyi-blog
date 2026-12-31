import { test, expect } from "@playwright/test"
import { DEV_TAG } from "./fixtures"

test.use({ viewport: { width: 390, height: 600 }, reducedMotion: "reduce" })

test("mobile contents and code controls work with the keyboard", async ({
  page,
}) => {
  await page.goto("/post-1")
  const wrap = page.getByRole("button", { name: "Wrap" })
  await wrap.click()
  await expect(wrap).toHaveAttribute("aria-pressed", "true")
  const open = page.getByRole("button", { name: "Open table of contents" })
  await open.click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(open).toBeFocused()
  await open.click()
  await dialog.getByText("Second section").click()
  await expect(dialog).toBeHidden()
  await expect(
    page.locator(".notion-h").filter({ hasText: "Second section" })
  ).toBeInViewport()
})

test("search from a missing page reaches posts beyond the first page", async ({
  page,
}) => {
  expect((await page.goto("/missing"))?.status()).toBe(404)
  const search = page.getByRole("searchbox")
  await search.fill("Fixture post 7")
  await search.press("Enter")
  await expect(page.locator(".mid article")).toHaveText([/Fixture post 7/])
})

test("serves PNG cards for public posts and excludes invalid pages", async ({
  request,
}) => {
  const card = await request.get("/og/card?slug=post-1")
  expect(card.headers()["content-type"]).toContain("image/png")
  const png = await card.body()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  for (const path of ["/og/card?slug=draft", "/page/99"]) {
    expect((await request.get(path)).status()).toBe(404)
  }
  const tag = "/tag/" + encodeURIComponent(DEV_TAG)
  expect((await request.get(tag)).headers()["x-robots-tag"]).toBeUndefined()
  expect(
    (await request.get(tag + "?order=asc")).headers()["x-robots-tag"]
  ).toContain("noindex")
})

test("back navigation restores the feed position", async ({ page }) => {
  await page.goto("/")
  const card = page.locator(".mid article").nth(3)
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }))
  const y = await page.evaluate(() => scrollY)
  expect(y).toBeGreaterThan(0)
  await card.click()
  await expect(page).toHaveURL(/post-4$/)
  await page.goBack()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1)
})

test("previews a slow image and opens it with Enter", async ({ page }) => {
  const file = {
    path: "public/android-chrome-192x192.png",
    contentType: "image/png",
  }
  const gate = Promise.withResolvers<void>()
  await page.route("**/api/notion-image?**", (r) => r.fulfill(file))
  const widths: string[] = []
  await page.route("**/_next/image?**", async (r) => {
    widths.push(new URL(r.request().url()).searchParams.get("w") ?? "")
    await gate.promise
    await r.fulfill(file)
  })
  const response = await page.goto("/post-6", { waitUntil: "domcontentloaded" })
  const img = page.locator("img[data-original-src]").first()
  try {
    await img.scrollIntoViewIfNeeded({ timeout: 10000 })
    expect(await response?.text()).toMatch(/<img[^>]+data:image\/webp;base64,/)
    await expect(img).toHaveCSS("background-image", /data:image\/webp;base64,/)
  } finally {
    gate.resolve()
  }
  await expect(img).toHaveCSS("filter", "none")
  await expect(img).toHaveCSS("background-image", "none")
  expect(widths).not.toContain("16")
  await expect(img).toHaveAttribute("tabindex", "0")
  await img.evaluate((image) => {
    image.addEventListener(
      "medium-zoom:opened",
      () => image.setAttribute("data-opened", "true"),
      { once: true }
    )
  })
  await img.press("Enter")
  await expect(img).toHaveAttribute("data-opened", "true")
  await expect(page.locator(".medium-zoom-overlay")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator(".medium-zoom-overlay")).toHaveCount(0)
})
