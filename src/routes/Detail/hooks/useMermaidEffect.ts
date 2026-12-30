import { ExtendedRecordMap } from "notion-types"
import { useEffect, useMemo } from "react"
import useScheme from "src/hooks/useScheme"
import { getCodeLanguages } from "src/libs/utils/notion/getCodeLanguages"
import { colors } from "src/styles"

const useMermaidEffect = (postId: string, recordMap: ExtendedRecordMap) => {
  const [scheme] = useScheme()
  const hasMermaid = useMemo(
    () => getCodeLanguages(recordMap).has("mermaid"),
    [recordMap]
  )

  useEffect(() => {
    if (!hasMermaid) return

    let canceled = false

    const renderDiagram = async (block: HTMLElement, index: number) => {
      const { default: mermaid } = await import("mermaid")
      if (canceled || !block.isConnected) return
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

      // Rendering replaces the source, so keep it for later scheme changes.
      const isRerender = block.dataset.mermaidSource !== undefined
      const source = block.dataset.mermaidSource ?? block.textContent ?? ""
      block.dataset.mermaidSource = source

      const { svg } = await mermaid.render(`mermaid-${index}`, source)
      if (canceled) return

      block.innerHTML = svg
      if (
        isRerender &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        block.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 300,
          easing: "ease-in-out",
        })
      }
    }
    let index = 0
    const visible = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          visible.unobserve(entry.target)
          renderDiagram(entry.target as HTMLElement, index++).catch(
            console.warn
          )
        }
      },
      { rootMargin: "300px" }
    )
    // Code components can mount independently after hydration.
    const seen = new WeakSet<Element>()
    const watch = () => {
      document.querySelectorAll("pre.language-mermaid").forEach((block) => {
        if (seen.has(block)) return
        seen.add(block)
        visible.observe(block)
      })
    }
    const observer = new MutationObserver(watch)
    observer.observe(document.querySelector("main") ?? document.body, {
      childList: true,
      subtree: true,
    })
    watch()
    return () => {
      canceled = true
      visible.disconnect()
      observer.disconnect()
    }
  }, [hasMermaid, postId, scheme])
}
export default useMermaidEffect
