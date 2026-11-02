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

/** Applies what react-notion-x does not: scrollable code and spoilers. */
export const enhanceNotionDom = (root: HTMLElement) => {
  markScrollableCodeBlocks(root)
  initializeSpoilers(root)
}
