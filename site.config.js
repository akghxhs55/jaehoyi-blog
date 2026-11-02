const CONFIG = {
  // profile setting (required)
  profile: {
    name: "Jaeho Yi",
    image: "/android-chrome-512x512.svg",
    role: "",
    bio: "",
    email: "akghxhs55@gmail.com",
    linkedin: "jaehoyi",
    github: "akghxhs55",
    instagram: "",
  },
  // blog setting (required)
  blog: {
    title: "Jaeho Yi",
    description: "Jaeho Yi's blog",
    scheme: "system", // 'light' | 'dark' | 'system'
  },

  // CONFIG configration (required)
  link: "https://www.jaehoyi.kr",
  since: 2024, // If leave this empty, current year will be used.
  timeZone: "Asia/Seoul", // Post dates are shown in this time zone.
  lang: "ko-KR", // ['en-US', 'zh-CN', 'zh-HK', 'zh-TW', 'ja-JP', 'es-ES', 'ko-KR']
  ogImageGenerateURL: "https://og-image-korean.vercel.app", // The link to generate OG image, don't end with a slash
  postsPerPage: 5,

  // notion configuration (required)
  notionConfig: {
    pageId: process.env.NOTION_PAGE_ID,
  },

  // plugin configuration (optional)
  googleAnalytics: {
    enable: false,
    config: {
      measurementId: process.env.NEXT_PUBLIC_GOOGLE_MEASUREMENT_ID || "",
    },
  },
  googleSearchConsole: {
    enable: true,
    config: {
      siteVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
    },
  },
  naverSearchAdvisor: {
    enable: true,
    config: {
      siteVerification: process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || "",
    },
  },
  isProd: process.env.VERCEL_ENV === "production", // distinguish between development and production environment (ref: https://vercel.com/docs/environment-variables#system-environment-variables)
  revalidateTime: 21600, // 6 hours — recommended window to balance freshness and calls
}

module.exports = { CONFIG }
