import { enableImageKeyboard } from "./enhanceNotionDom"
import { getImageProps } from "next/image"
import type { ImageProps } from "next/image"
import { createContext, useContext, type SyntheticEvent } from "react"

export const LeadImage = createContext<string | undefined>(undefined)

const DEFAULT_SIZES = "(max-width: 768px) calc(100vw - 2rem), 800px"
const IMAGE_QUALITY = 75
const OPTIMIZE_PARAM = /&optimize=1(?=&|$)/

const clearPreview = (image: HTMLImageElement) => {
  image.style.removeProperty("background-image")
  image.style.removeProperty("background-size")
}

// Cached images can finish before React attaches the load handler.
const clearCompletedPreview = (image: HTMLImageElement | null) => {
  if (image?.complete && image.naturalWidth) clearPreview(image)
}

/** Falls back to the original when the optimizer cannot load an image. */
const showOriginalImage = (event: SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget
  const { originalSrc } = image.dataset
  if (!originalSrc || !image.srcset) return clearPreview(image)

  image.removeAttribute("srcset")
  image.src = originalSrc
}

// These images keep their CSS layout, which width and height only give a ratio
// to reserve space with. Only the optimized sources come from next/image.
const NotionImage = ({
  alt = "",
  blurDataURL,
  className,
  height,
  loading,
  onLoad,
  sizes = DEFAULT_SIZES,
  src,
  style,
  width,
}: ImageProps) => {
  const source = typeof src === "string" ? src : ""
  const lead = useContext(LeadImage)
  const priority =
    !!lead && source.includes("blockId=" + encodeURIComponent(lead) + "&")
  const optimized = OPTIMIZE_PARAM.test(source)
    ? getImageProps({
        alt,
        fill: true,
        quality: IMAGE_QUALITY,
        sizes,
        src: source,
      }).props
    : undefined

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={source}
      ref={blurDataURL ? clearCompletedPreview : undefined}
      alt={alt}
      className={className}
      data-original-src={optimized && source.replace(OPTIMIZE_PARAM, "")}
      height={height}
      fetchPriority={priority ? "high" : "auto"}
      loading={priority || loading === "eager" ? "eager" : "lazy"}
      onError={showOriginalImage}
      onLoad={(event) => {
        if (blurDataURL) clearPreview(event.currentTarget)
        onLoad?.(event)
        enableImageKeyboard(event.currentTarget)
      }}
      sizes={optimized?.sizes}
      srcSet={optimized?.srcSet}
      src={optimized?.src ?? source}
      style={
        blurDataURL
          ? {
              ...style,
              backgroundImage: `url("${blurDataURL}")`,
              backgroundSize: "cover",
            }
          : style
      }
      width={width}
    />
  )
}

export default NotionImage
