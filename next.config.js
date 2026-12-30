module.exports = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [70, 75],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 480, 640, 768, 960, 1120, 1280],
    imageSizes: [16, 96, 128, 256, 384],
    localPatterns: [
      {
        pathname: "/api/notion-image",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.notion.so",
      },
      {
        protocol: "https",
        hostname: "**.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "lh5.googleusercontent.com",
      },
    ],
  },
  // Ensure Notion-related ESM/CJS packages are bundled for SSR on Vercel
  // to avoid "Failed to load external module ... notion-client/notion-utils" errors.
  transpilePackages: [
    "notion-client",
    "notion-utils",
    "notion-types",
    "react-notion-x",
  ],
  experimental: {
    scrollRestoration: true,
    globalNotFound: true,
    staticGenerationRetryCount: 3,
    staticGenerationMaxConcurrency: 1,
    staticGenerationMinPagesPerWorker: 1000,
  },
  async redirects() {
    return [
      // /?page=2 -> /page/2
      // Query redirects for tag/category are intentionally absent: Next.js
      // responds 500 to repeated values and to non-ASCII values in them.
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: '(?<page>\\d+)' }],
        permanent: true,
        destination: '/page/:page',
      },
    ]
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Match query parameters on list URLs only, never the dynamic path terms.
      ...["/", "/page/:page", "/tag/:term", "/category/:term",
        "/tag/:term/page/:page", "/category/:term/page/:page"].flatMap(source =>
        ["q","order","tag","category","tagMode"].map(key => ({
          source,
          has: [{ type:"query", key }],
          headers: [{ key:"X-Robots-Tag",value:"noindex, follow" }],
        }))
      ),
    ]
  },
};
