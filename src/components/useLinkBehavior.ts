import { useRouter } from "next/router"
import { KeyboardEvent, MouseEvent } from "react"

/**
 * Makes an element act as a link, for the ones placed inside a post card. They
 * cannot be real links (<a> cannot nest), and must keep the card's link from
 * also handling the event.
 */
const useLinkBehavior = (href: string) => {
  const router = useRouter()

  const navigate = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault()
    event.stopPropagation()
    router.push(href)
  }

  return {
    role: "link",
    tabIndex: 0,
    onClick: navigate,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") navigate(event)
    },
  }
}

export default useLinkBehavior
