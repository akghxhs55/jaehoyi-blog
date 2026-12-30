import styled from "@emotion/styled"
import { useEffect, useRef } from "react"

export default function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = bar.current
    const body = element?.parentElement
    if (!body || !element) return

    // Track the article alone, excluding comments and recommendations.
    const update = () => {
      const { top, height } = body.getBoundingClientRect()
      const distance = height - window.innerHeight + 60
      const fraction =
        distance <= 0 ? 1 : Math.min(1, Math.max(0, (60 - top) / distance))
      element.style.transform = `scaleX(${fraction})`
    }
    const observer = new ResizeObserver(update)
    observer.observe(body)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    update()
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])
  return <Bar aria-hidden="true" ref={bar} />
}

const Bar = styled.div`
  position: fixed;
  z-index: 31;
  inset: 0 0 auto;
  height: 3px;
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.colors.mauve},
    ${({ theme }) => theme.colors.blue}
  );
  transform: scaleX(0);
  transform-origin: left;
  pointer-events: none;
`
