import { createElement, type ReactNode } from "react"
import Prism from "prismjs/prism"
import "prismjs/components/prism-css-extras.js"
import "prismjs/components/prism-js-extras.js"
import "prismjs/components/prism-json.js"
import "prismjs/components/prism-jsx.js"
import "prismjs/components/prism-typescript.js"
import "prismjs/components/prism-tsx.js"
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

// Disable Prism’s automatic page-wide pass. React renders individual tokens.
Prism.manual = true

type Token =
  | string
  | Token[]
  | {
      type: string
      alias?: string | string[]
      content: Token
    }

// Keep React in charge of the code tree, including escaped user text.
function render(token: Token, index = 0): ReactNode {
  if (typeof token === "string") return token
  if (Array.isArray(token)) return token.map(render)
  const className = ["token", token.type].concat(token.alias ?? []).join(" ")
  return createElement("span", { className, key: index }, render(token.content))
}

export function highlightCode(source: string, language: string) {
  const grammar = Prism.languages[language]
  if (!grammar || typeof grammar !== "object") return source
  return render(Prism.tokenize(source, grammar))
}
