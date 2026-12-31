import { expect, test } from "@playwright/test"

for (const javaScriptEnabled of [false, true]) {
  test.describe(javaScriptEnabled ? "hydrated article" : "server HTML", () => {
    test.use({ javaScriptEnabled })
    test("keeps Notion lists valid, heading levels compact and code readable", async ({
      page,
    }) => {
      const errors: string[] = []
      page.on("pageerror", (e) => errors.push(e.message))
      page.on("console", (m) => {
        if (m.type() === "error" && /hydrat|React error/i.test(m.text()))
          errors.push(m.text())
      })
      await page.route("**/_next/image?**", (route) =>
        route.fulfill({
          path: "public/android-chrome-192x192.png",
          contentType: "image/png",
        })
      )
      const response = await page.goto("/post-5")
      expect(await response?.text()).toMatch(/<img[^>]+data:image\/webp;base64,/)
      await expect(page.locator("main")).toHaveCount(1)
      const article = page.locator("article").first()
      const img = article.locator("img[data-original-src]").first()
      await expect(img).toHaveAttribute("loading", "eager")
      await expect(img).toHaveAttribute("fetchpriority", "high")
      const code = article.locator("ul > li > pre > code")
      if (javaScriptEnabled) {
        await expect(img).toHaveCSS("background-image", "none")
        await code.scrollIntoViewIfNeeded()
        await expect(code.locator(".token").first()).toBeVisible()
        await article.getByRole("button", { name: "Wrap" }).click()
        await expect(
          article.getByRole("button", { name: "Wrap" })
        ).toHaveAttribute("aria-pressed", "true")
      }
      await expect(code).toHaveText("const a = '<div>'")
      await expect(article.locator("h2.notion-h3")).toContainText(
        "First heading"
      )
      await expect(article.locator("ul > :not(li), ol > :not(li)")).toHaveCount(
        0
      )
      await expect(article.locator("ul > li > ol > li")).toContainText(
        "First step"
      )
      await expect(article.locator("ul > li > ul > li")).toContainText(
        "Inside the bullet"
      )
      expect(errors).toEqual([])
    })
  })
}
