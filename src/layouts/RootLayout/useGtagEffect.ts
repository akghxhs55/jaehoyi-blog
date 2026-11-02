import { useRouter } from "next/router"
import { useEffect } from "react"
import { CONFIG } from "site.config"
import { pageview } from "src/libs/gtag"

const useGtagEffect = () => {
  const router = useRouter()

  useEffect(() => {
    if (!CONFIG.isProd || !CONFIG.googleAnalytics.enable) return

    router.events.on("routeChangeComplete", pageview)
    return () => router.events.off("routeChangeComplete", pageview)
  }, [router.events])
}

export default useGtagEffect
