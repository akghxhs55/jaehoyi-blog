import { useState } from "react"
import { HydrationBoundary, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AppProps } from "next/app"
import Head from "next/head"
import Router from "next/router"
import NProgress from "nprogress"
import { CONFIG } from "site.config"
import { RootLayout } from "src/layouts"

import "nprogress/nprogress.css"
import "katex/dist/katex.min.css"

// Emotion SSR: provide cache to keep classNames stable across SSR/CSR
import { CacheProvider, EmotionCache } from "@emotion/react"
import createEmotionCache from "src/libs/emotion/createEmotionCache"

// core styles shared by all of react-notion-x (required)
import "react-notion-x/src/styles.css"

// used for code syntax highlighting (optional)
import "prismjs/themes/prism-tomorrow.css"

Router.events.on("routeChangeStart", () => NProgress.start())
Router.events.on("routeChangeComplete", () => NProgress.done())
Router.events.on("routeChangeError", () => NProgress.done())

// Client-side Emotion cache (reused across navigations)
const clientSideEmotionCache = createEmotionCache()

type MyAppProps = AppProps & { emotionCache?: EmotionCache }

function App({
  Component,
  pageProps,
  emotionCache = clientSideEmotionCache,
}: MyAppProps) {
  // Created per render on the server, once in the browser. A module-level client
  // would keep every page's data alive on the server, and HydrationBoundary
  // would then render a regenerated page with the data of its previous render.
  const [queryClient] = useState(() => new QueryClient())

  return (
    <CacheProvider value={emotionCache}>
      <QueryClientProvider client={queryClient}>
        <Head>
          <title>{CONFIG.blog.title}</title>
          <meta name="description" content={CONFIG.blog.description} />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>

        <HydrationBoundary state={pageProps.dehydratedState}>
          <RootLayout>
            <Component {...pageProps} />
          </RootLayout>
        </HydrationBoundary>
      </QueryClientProvider>
    </CacheProvider>
  )
}

export default App
