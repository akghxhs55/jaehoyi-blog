import Image from "next/image"
import type { ImageProps } from "next/image"

const NotionImage = ({ width, height, fill, ...props }: ImageProps) => {
  const src = typeof props.src === "string" ? props.src : ""
  const isAnimatedGif = src.toLowerCase().includes(".gif")
  const isNotionImageProxy = src.startsWith("/api/notion-image?")
  const alt = props.alt || ""

  if (!width || !height) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt={alt}
        className={props.className}
        loading={props.loading === "eager" ? "eager" : "lazy"}
        onLoad={props.onLoad}
        src={src}
        style={props.style}
      />
    )
  }

  return (
    <Image
      {...props}
      alt={alt}
      fill={fill}
      width={width}
      height={height}
      sizes={props.sizes || "(max-width: 768px) calc(100vw - 2rem), 800px"}
      quality={props.quality || 75}
      unoptimized={props.unoptimized || isAnimatedGif || isNotionImageProxy}
    />
  )
}

export default NotionImage
