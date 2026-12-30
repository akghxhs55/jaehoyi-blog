export const markScrollableCodeBlocks = (root: HTMLElement) => {
  root.querySelectorAll<HTMLElement>("pre.notion-code").forEach((pre) => {
    const code = pre.querySelector<HTMLElement>(":scope > code")

    pre.classList.toggle(
      "has-horizontal-scroll",
      code ? code.scrollWidth > code.clientWidth : false
    )
  })
}

const setSpoilerRevealed = (spoiler: HTMLElement, isRevealed: boolean) => {
  spoiler.classList.toggle("is-revealed", isRevealed)
  spoiler.setAttribute("aria-expanded", String(isRevealed))
  spoiler.setAttribute(
    "aria-label",
    isRevealed ? "스포일러 숨기기" : "스포일러 보기"
  )
}

/** Notion convention: purple text background means spoiler. */
const initializeSpoilers = (root: HTMLElement) => {
  root
    .querySelectorAll<HTMLElement>("span.notion-purple_background")
    .forEach((spoiler) => {
      if (spoiler.dataset.spoilerInitialized) return

      spoiler.dataset.spoilerInitialized = "true"
      spoiler.classList.add("notion-spoiler")
      spoiler.tabIndex = 0
      spoiler.setAttribute("role", "button")
      setSpoilerRevealed(spoiler, false)

      const toggle = () =>
        setSpoilerRevealed(spoiler, !spoiler.classList.contains("is-revealed"))

      spoiler.addEventListener("click", toggle)
      spoiler.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return

        event.preventDefault()
        toggle()
      })
    })
}

const ZOOMED_IMAGE_SELECTOR = ":scope > img.medium-zoom-image--opened"

/**
 * Swaps a zoomed image for its original once that has loaded. medium-zoom only
 * zooms into the largest optimized size, which stays on screen until then.
 */
export const showOriginalInZoom = async (event: Event) => {
  const image = event.target
  if (!(image instanceof HTMLImageElement) || !image.srcset) return

  const { originalSrc } = image.dataset
  if (!originalSrc) return

  // medium-zoom appends the image it zooms into last, above the animated clone.
  const zoomedImages = document.body.querySelectorAll<HTMLImageElement>(
    ZOOMED_IMAGE_SELECTOR
  )
  const zoomed = zoomedImages[zoomedImages.length - 1]
  if (!zoomed) return

  const original = new Image()
  original.src = originalSrc

  try {
    await original.decode()
  } catch {
    return
  }

  // The zoom may have closed while the original was loading.
  if (!zoomed.isConnected) return

  // medium-zoom never removes its load listener, which would compute the zoom
  // again from the already zoomed size and so undo it.
  zoomed.addEventListener("load", (event) => event.stopImmediatePropagation(), {
    capture: true,
    once: true,
  })
  zoomed.removeAttribute("srcset")
  zoomed.removeAttribute("sizes")
  zoomed.src = originalSrc
}

/** Applies what react-notion-x does not: scrollable code and spoilers. */
export const enhanceNotionDom = (root: HTMLElement) => {
  markScrollableCodeBlocks(root)
  initializeSpoilers(root)
  root
    .querySelectorAll<HTMLElement>("pre.notion-code:not(.language-mermaid)")
    .forEach((pre) => {
      if (pre.querySelector(".code-tools")) return
      const code = pre.querySelector("code")
      if (!code) return
      const copy = pre.querySelector<HTMLElement>(".notion-code-copy-button")
      if (copy) {
        copy.setAttribute("aria-label", "Copy code")
        if (copy.tagName !== "BUTTON") {
          copy.tabIndex = 0
          copy.setAttribute("role", "button")
          copy.onkeydown = (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              copy.click()
            }
          }
        }
      }
      const tools = document.createElement("div")
      tools.className = "code-tools"
      const name = document.createElement("span")
      name.textContent =
        [...pre.classList].find((c) => c.startsWith("language-"))?.slice(9) ||
        "Code"
      const wrap = document.createElement("button")
      wrap.type = "button"
      wrap.textContent = "Wrap"
      wrap.setAttribute("aria-pressed", "false")
      wrap.onclick = () => {
        wrap.setAttribute(
          "aria-pressed",
          String(pre.classList.toggle("wrap-code"))
        )
        markScrollableCodeBlocks(root)
      }
      tools.append(name, wrap)
      pre.prepend(tools)
    })
  root
    .querySelectorAll<HTMLImageElement>("img.medium-zoom-image")
    .forEach(enableImageKeyboard)
}
export const enableImageKeyboard = (image: HTMLImageElement) => {
  if (!image.classList.contains("medium-zoom-image")) return
  if (image.closest("a,button") || image.hasAttribute("tabindex")) return
  image.tabIndex = 0
  image.setAttribute("role", "button")
  image.setAttribute(
    "aria-label",
    image.alt ? "Zoom: " + image.alt : "Zoom image"
  )
  image.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      image.click()
    }
  }
}
