import type { CodeBlock } from "notion-types"
import { getBlockTitle, getTextContent } from "notion-utils"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { FiCopy } from "react-icons/fi"
import { Text, useNotionContext } from "react-notion-x"
import { toPrismLanguage } from "./codeLanguage"

function Snippet({ source, language }: { source: string; language: string }) {
  const code = useRef<HTMLElement>(null)
  const [tokens, setTokens] = useState<ReactNode>()
  const [wrapped, setWrapped] = useState(false)
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    const element = code.current
    if (!element || language === "plain-text") return
    let canceled = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        import("./highlightCode")
          .then(({ highlightCode }) => {
            if (!canceled) setTokens(highlightCode(source, language))
          })
          .catch(console.warn)
      },
      { rootMargin: "250px" }
    )
    observer.observe(element)
    return () => {
      canceled = true
      observer.disconnect()
    }
  }, [source, language])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Leave the code selected for manual copying when clipboard access is denied.
      if (code.current) window.getSelection()?.selectAllChildren(code.current)
    }
  }

  return (
    <pre
      className={`notion-code language-${language}${wrapped ? " wrap-code" : ""}`}
    >
      <span className="notion-code-copy">
        <button
          className="notion-code-copy-button"
          type="button"
          aria-label={copied ? "Copied" : "Copy code"}
          data-copied={copied}
          onClick={copy}
        >
          <FiCopy aria-hidden="true" />
        </button>
      </span>
      <span className="code-tools">
        <span>{language}</span>
        <button
          type="button"
          aria-pressed={wrapped}
          onClick={() => setWrapped(!wrapped)}
        >
          Wrap
        </button>
      </span>
      <code ref={code} tabIndex={0} className={"language-" + language}>
        {tokens ?? source}
      </code>
    </pre>
  )
}

export default function Code({ block }: { block: CodeBlock }) {
  const { recordMap } = useNotionContext()
  const source = getBlockTitle(block, recordMap)
  const language = toPrismLanguage(
    getTextContent(block.properties.language) || "typescript"
  )
  const caption = block.properties.caption
  return (
    <>
      {language === "mermaid" ? (
        <pre className="notion-code language-mermaid">{source}</pre>
      ) : (
        <Snippet
          key={block.id + language + source}
          source={source}
          language={language}
        />
      )}
      {caption && (
        <div className="notion-asset-caption">
          <Text value={caption} block={block} />
        </div>
      )}
    </>
  )
}
