import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query"
import { getCookie, setCookie } from "cookies-next"
import { useCallback, useEffect } from "react"
import { CONFIG } from "site.config"
import { queryKey } from "src/constants/queryKey"
import { SchemeType } from "src/types"

const SCHEME_COOKIE = "scheme"
const SCHEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const DARK_MODE_QUERY = "(prefers-color-scheme: dark)"

const followsSystemScheme = CONFIG.blog.scheme === "system"
const DEFAULT_SCHEME = followsSystemScheme
  ? "light"
  : (CONFIG.blog.scheme as SchemeType)

const toScheme = (prefersDark: boolean): SchemeType =>
  prefersDark ? "dark" : "light"

const getChosenScheme = () => {
  const scheme = getCookie(SCHEME_COOKIE)
  return scheme === "light" || scheme === "dark" ? scheme : undefined
}

const useScheme = (): [SchemeType, (scheme: SchemeType) => void] => {
  const queryClient = useQueryClient()

  // The cache only shares the scheme between components; nothing is fetched.
  const { data = DEFAULT_SCHEME } = useQuery<SchemeType>({
    queryKey: queryKey.scheme(),
    queryFn: skipToken,
    initialData: DEFAULT_SCHEME,
  })

  const chooseScheme = useCallback(
    (scheme: SchemeType) => {
      setCookie(SCHEME_COOKIE, scheme, {
        maxAge: SCHEME_COOKIE_MAX_AGE,
        path: "/",
        sameSite: "lax",
      })
      queryClient.setQueryData(queryKey.scheme(), scheme)
    },
    [queryClient]
  )

  return [data, chooseScheme]
}

/**
 * Applies the visitor's scheme after hydration. Call it once, at the app root.
 * A scheme they chose wins; otherwise the page keeps following the system.
 */
export const useSchemeSync = () => {
  const queryClient = useQueryClient()

  useEffect(() => {
    const applyScheme = (scheme: SchemeType) =>
      queryClient.setQueryData(queryKey.scheme(), scheme)

    const chosenScheme = getChosenScheme()
    if (chosenScheme) applyScheme(chosenScheme)
    if (!followsSystemScheme) return

    const mediaQuery = window.matchMedia(DARK_MODE_QUERY)
    if (!chosenScheme) applyScheme(toScheme(mediaQuery.matches))

    const handleChange = (event: MediaQueryListEvent) => {
      if (!getChosenScheme()) applyScheme(toScheme(event.matches))
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [queryClient])
}

export default useScheme
