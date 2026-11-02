import { CONFIG } from "site.config"

// https://developers.google.com/analytics/devguides/collection/gtagjs/pages
export const pageview = (url: string) => {
  window.gtag("config", CONFIG.googleAnalytics.config.measurementId, {
    page_path: url,
  })
}
