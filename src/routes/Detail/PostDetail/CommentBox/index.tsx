import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"

const SimpleComment = dynamic(() => import("./SimpleComment"), { ssr: false })

type Props = {
  postId: string
}

/** Loads comments only once the reader gets near them. */
const CommentBox: React.FC<Props> = ({ postId }) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "300px 0px" }
    )
    observer.observe(node)

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={containerRef}>
      {isVisible && <SimpleComment key={postId} slug={postId} />}
    </div>
  )
}

export default CommentBox
