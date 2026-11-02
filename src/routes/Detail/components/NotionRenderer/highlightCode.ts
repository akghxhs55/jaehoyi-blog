import Prism from "prismjs/prism"
import "prismjs/components/prism-markup-templating.js"
import "prismjs/components/prism-markup.js"
import "prismjs/components/prism-bash.js"
import "prismjs/components/prism-c.js"
import "prismjs/components/prism-cpp.js"
import "prismjs/components/prism-csharp.js"
import "prismjs/components/prism-js-templates.js"
import "prismjs/components/prism-kotlin.js"
import "prismjs/components/prism-markdown.js"
import "prismjs/components/prism-powershell.js"
import "prismjs/components/prism-python.js"
import "prismjs/components/prism-rust.js"

const LANGUAGE_PREFIX = "language-"

/** Maps the language names Notion uses to the ids Prism expects. */
const LANGUAGE_ALIASES: Record<string, string> = {
  // C family
  "c#": "csharp",
  cs: "csharp",
  "f#": "fsharp",
  fs: "fsharp",
  "c++": "cpp",
  cplusplus: "cpp",
  "obj-c": "objectivec",
  "objective-c": "objectivec",
  objc: "objectivec",
  // Web
  html: "markup",
  xhtml: "markup",
  xml: "markup",
  svg: "markup",
  mathml: "markup",
  js: "javascript",
  ts: "typescript",
  // Shells
  shell: "bash",
  sh: "bash",
  zsh: "bash",
  console: "bash",
  pwsh: "powershell",
  ps: "powershell",
  ps1: "powershell",
  // Others
  py: "python",
  rb: "ruby",
  yml: "yaml",
  md: "markdown",
  golang: "go",
  dockerfile: "docker",
}

const toPrismLanguage = (language: string) => {
  const name = language.toLowerCase().trim()
  const compactName = name.replace(/[^a-z0-9]+/g, "")

  return (
    LANGUAGE_ALIASES[name] ??
    LANGUAGE_ALIASES[compactName] ??
    name.replace(/[^a-z0-9]+/g, "-")
  )
}

const getLanguageClasses = (element: Element) =>
  Array.from(element.classList).filter((name) =>
    name.startsWith(LANGUAGE_PREFIX)
  )

const normalizeLanguageClasses = (root: HTMLElement) => {
  // Remove language-none which can interfere with Prism
  root
    .querySelectorAll(".language-none")
    .forEach((element) => element.classList.remove("language-none"))

  root.querySelectorAll<HTMLElement>("pre, code").forEach((element) => {
    // Skip already tokenized code blocks to reduce churn
    if (element.matches("code") && element.querySelector("span.token")) return

    const languageClasses = getLanguageClasses(element)
    if (languageClasses.length === 0) return

    const language = languageClasses[0].slice(LANGUAGE_PREFIX.length)
    const normalizedClass = `${LANGUAGE_PREFIX}${toPrismLanguage(language)}`
    if (languageClasses.length === 1 && languageClasses[0] === normalizedClass) {
      return
    }

    // Keep the paired <pre> and <code> in sync
    const pair = element.matches("pre")
      ? element.querySelector("code")
      : element.closest("pre")

    for (const target of [element, pair]) {
      target?.classList.remove(...getLanguageClasses(target))
      target?.classList.add(normalizedClass)
    }
  })
}

/** Lives in its own module so that posts without code do not download Prism. */
export const highlightCode = (root: HTMLElement) => {
  normalizeLanguageClasses(root)
  Prism.highlightAllUnder(root)
}
