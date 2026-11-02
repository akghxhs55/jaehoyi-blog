import { ThemeProvider } from "@emotion/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { NextRouter } from "next/router"
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime"
import type { ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createTheme } from "src/styles/theme"

/** Server-renders a component with the providers the app gives it. */
export const renderWithApp = (
  element: ReactElement,
  query: NextRouter["query"] = {}
) => {
  const router = {
    route: "/",
    pathname: "/",
    asPath: "/",
    basePath: "",
    query,
    isReady: true,
    isFallback: false,
    isLocaleDomain: false,
    isPreview: false,
    push: async () => true,
    replace: async () => true,
    reload: () => undefined,
    back: () => undefined,
    forward: () => undefined,
    beforePopState: () => undefined,
    prefetch: async () => undefined,
    events: { on: () => undefined, off: () => undefined, emit: () => undefined },
  } as NextRouter

  return renderToStaticMarkup(
    <RouterContext.Provider value={router}>
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider theme={createTheme({ scheme: "light" })}>
          {element}
        </ThemeProvider>
      </QueryClientProvider>
    </RouterContext.Provider>
  )
}

export const decodeHtmlAttribute = (value: string) =>
  value.replace(/&amp;/g, "&")

export const extractPostTitles = (html: string) =>
  Array.from(html.matchAll(/<h2>(.*?)<\/h2>/g), (match) => match[1])
