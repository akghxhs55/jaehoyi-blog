import createCache from "@emotion/cache"

// Create a custom Emotion cache with a predictable key and optional insertion point.
// This helps keep class name generation deterministic between SSR and CSR.
export default function createEmotionCache() {
  const insertionPoint =
    typeof document === "undefined"
      ? undefined
      : (document.querySelector<HTMLMetaElement>(
          'meta[name="emotion-insertion-point"]'
        ) ?? undefined)

  return createCache({ key: "css", insertionPoint })
}
