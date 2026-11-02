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

    window.addEventListener("click", handleClick)
    return () => window.removeEventListener("click", handleClick)
  }, [isOpened])

  return [menuRef, isOpened, () => setIsOpened(true)]
}

export default useDropdown
