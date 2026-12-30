import { useCallback } from "react"

// Reuse Next's optimizer for tiny placeholders without embedding image bytes
// in the page or requesting previews for offscreen images.
export function useBlurPreview(src?: string) {
  return useCallback(
    (image: HTMLImageElement | null) => {
      if (
        !image ||
        !src ||
        image.complete ||
        !image.srcset ||
        !("IntersectionObserver" in window)
      )
        return
      const clear = () => {
        image.style.removeProperty("background-image")
        image.style.removeProperty("background-size")
        image.style.removeProperty("filter")
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer.disconnect()
          if (image.complete) return
          const url =
            "/_next/image?" +
            new URLSearchParams({ url: src, w: "16", q: "70" })
          image.style.backgroundImage = `url("${url}")`
          image.style.backgroundSize = "cover"
          image.style.filter = "blur(8px)"
        },
        { rootMargin: "200px" }
      )
      observer.observe(image)
      image.addEventListener("load", clear)
      image.addEventListener("error", clear)
      return () => {
        observer.disconnect()
        image.removeEventListener("load", clear)
        image.removeEventListener("error", clear)
        clear()
      }
    },
    [src]
  )
}
