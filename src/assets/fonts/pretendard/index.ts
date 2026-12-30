import localFont from "next/font/local"

// Font fallback loads the common Hangul and extended sets only when needed.
export const pretendard = localFont({
  declarations: [{ prop: "unicode-range", value: "U+0000-2FFF" }],
  src: [
    { path: "./latin-Regular.woff2", weight: "400" },
    { path: "./latin-Bold.woff2", weight: "700" },
  ],
  preload: false,
  adjustFontFallback: false,
})
export const hangul = localFont({
  declarations: [{ prop: "unicode-range", value: "U+AC00-D7A3" }],
  src: [
    { path: "./hangul-Regular.woff2", weight: "400" },
    { path: "./hangul-Bold.woff2", weight: "700" },
  ],
  preload: false,
  adjustFontFallback: false,
})
export const extended = localFont({
  declarations: [{ prop: "unicode-range", value: "U+3000-FDFF, U+FE10-FFFF" }],
  src: [
    { path: "./other-Regular.woff2", weight: "400" },
    { path: "./other-Bold.woff2", weight: "700" },
  ],
  preload: false,
  adjustFontFallback: false,
})
