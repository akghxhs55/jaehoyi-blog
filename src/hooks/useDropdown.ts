import { RefObject, useEffect, useRef, useState } from "react"

type UseDropdown = () => [RefObject<HTMLDivElement | null>, boolean, () => void]

/** Opens a menu that closes on any click outside the element holding the ref. */
const useDropdown: UseDropdown = () => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [isOpened, setIsOpened] = useState(false)

  useEffect(() => {
    if (!isOpened) return

    const handleClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpened(false)
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setIsOpened(false)
      menuRef.current?.querySelector("button")?.focus()
    }
    window.addEventListener("keydown", handleKey)
    window.addEventListener("click", handleClick)
    return () => {
      window.removeEventListener("keydown", handleKey)
      window.removeEventListener("click", handleClick)
    }
  }, [isOpened])

  return [menuRef, isOpened, () => setIsOpened((open) => !open)]
}

export default useDropdown
