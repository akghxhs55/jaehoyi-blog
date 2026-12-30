import { ExtendedRecordMap } from "notion-types"
import { useEffect, useMemo } from "react"
import useScheme from "src/hooks/useScheme"
import { getCodeLanguages } from "src/libs/utils/notion/getCodeLanguages"
import { colors } from "src/styles"

const POLL_INTERVAL_MS = 100
const POLL_TIMEOUT_MS = 5000

/** Code blocks mount after hydration, so wait for them to reach the DOM. */
const waitForMermaidBlocks = async (isCanceled: () => boolean) => {
  const startedAt = Date.now()

  while (!isCanceled() && Date.now() - startedAt < POLL_TIMEOUT_MS) {
    const blocks = document.querySelectorAll<HTMLElement>("pre.language-mermaid")
    if (blocks.length > 0) return Array.from(blocks)

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
  }

  return []
}

const useMermaidEffect = (postId: string, recordMap: ExtendedRecordMap) => {
  const [scheme] = useScheme()
  const hasMermaid = useMemo(
    () => getCodeLanguages(recordMap).has("mermaid"),
    [recordMap]
  )

  useEffect(() => {
    if (!hasMermaid) return

    let canceled = false
    const isCanceled = () => canceled

    const renderDiagrams = async () => {
      const blocks = await waitForMermaidBlocks(isCanceled)
      if (blocks.length === 0) return

      const { default: mermaid } = await import("mermaid")
      const palette = colors[scheme]
      mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: {
          darkMode: scheme === "dark",
          background: palette.mantle,
          primaryColor: palette.surface0,
          primaryBorderColor: palette.mauve,
          primaryTextColor: palette.text,
          secondaryColor: palette.surface1,
          secondaryBorderColor: palette.blue,
          tertiaryColor: palette.base,
          tertiaryBorderColor: palette.overlay0,
          lineColor: palette.overlay2,
          noteBkgColor: palette.surface0,
          noteBorderColor: palette.yellow,
          noteTextColor: palette.text,
        },
      })

      await Promise.all(
        blocks.map(async (block, index) => {
          // Rendering replaces the source, so keep it for later scheme changes.
          const isRerender = block.dataset.mermaidSource !== undefined
          const source = block.dataset.mermaidSource ?? block.textContent ?? ""
          block.dataset.mermaidSource = source

          const { svg } = await mermaid.render(`mermaid-${index}`, source)
          if (canceled) return

          block.innerHTML = svg
          if (isRerender && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            block.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 300,
              easing: "ease-in-out",
            })
          }
        })
      )
    }

    renderDiagrams().catch((error) => console.warn(error))

    return () => {
      canceled = true
    }
  }, [hasMermaid, postId, scheme])
}

export default useMermaidEffect
