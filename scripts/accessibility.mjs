import { chromium } from "@playwright/test"
import { mkdir, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const output = process.env.AUDIT_OUTPUT || "reports"
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
})
try {
  for (const [route, width, colorScheme] of [
    ["/", 390, "light"],
    ["/post-1", 390, "dark"],
    ["/", 1360, "dark"],
    ["/post-1", 1360, "light"],
    ["/missing", 390, "light"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      colorScheme,
    })
    await page.goto("http://127.0.0.1:3100" + route)
    if (route === "/post-1") await page.locator(".code-tools").first().waitFor()
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") })
    // The standalone 404 has no theme provider. Other pages hydrate in light
    // mode before applying the system scheme and transitioning their colors.
    if (route !== "/missing") {
      await page.waitForFunction((scheme) => {
        if (getComputedStyle(document.body).colorScheme !== scheme) return false
        return !document
          .getAnimations()
          .some(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty.endsWith("color") &&
              animation.playState === "running"
          )
      }, colorScheme)
    }
    const { violations } = await page.evaluate(() =>
      window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    )
    const name = (route.slice(1) || "home") + "-" + width
    await writeFile(
      output + "/" + name + ".json",
      JSON.stringify(violations, null, 2)
    )
    console.log(
      name,
      violations.map((v) => [v.id, v.impact, v.nodes.length])
    )
    if (violations.some((v) => ["serious", "critical"].includes(v.impact)))
      process.exitCode = 1
    await page.close()
  }
} finally {
  await browser.close()
}
