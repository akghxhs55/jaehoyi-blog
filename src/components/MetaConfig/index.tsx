import { CONFIG } from "site.config"
import Head from "next/head"
import { TPostType } from "src/types"

export type MetaConfigProps = {
  title: string
  /** The browser and search result title. Defaults to `title`. */
  documentTitle?: string
  description: string
  type: "Website" | TPostType
  date?: string
  /** Defaults to `date`. */
  modifiedDate?: string
  /** Defaults to a generated image of the title. */
  image?: string
  slug?: string
  url: string
  tags?: string[]
  /** Must have a category page: it is linked from the breadcrumb. */
  category?: string
}

const isArticle = (type: MetaConfigProps["type"]) =>
  type === "Post" || type === "Paper"

const ensureAbsoluteUrl = (pathOrUrl?: string) => {
  if (!pathOrUrl) return undefined
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`
  return `${CONFIG.link}${path}`
}

// Social cards need a raster image, which the profile image may not be.
const getShareImageUrl = ({ image, url, type, slug }: MetaConfigProps) => {
  if (image) return ensureAbsoluteUrl(image)
  const card = new URL("/og/card", CONFIG.link)
  if (type !== "Website")
    card.searchParams.set(
      "slug",
      slug ?? new URL(url, CONFIG.link).pathname.slice(1)
    )
  return card.href
}

const siteUrl = `${CONFIG.link}/`

const getProfileUrls = () => {
  const { github, linkedin, instagram } = CONFIG.profile

  return [
    github && `https://github.com/${github}`,
    linkedin && `https://www.linkedin.com/in/${linkedin}`,
    instagram && `https://www.instagram.com/${instagram}`,
  ].filter(Boolean)
}

// JSON-LD sits in a script tag, where a "</script>" in a title would end it.
const serializeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c")

export const buildJsonLd = (props: MetaConfigProps) => {
  const lang = CONFIG.lang
  // A personal blog: the person is both the author and the publisher.
  const person = {
    "@type": "Person",
    name: CONFIG.profile.name,
    url: siteUrl,
    image: ensureAbsoluteUrl(CONFIG.profile.image),
    sameAs: getProfileUrls(),
  }

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: CONFIG.blog.title,
    alternateName:
      CONFIG.blog.title !== CONFIG.profile.name
        ? CONFIG.profile.name
        : undefined,
    url: siteUrl,
    inLanguage: lang,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
    publisher: person,
  }

  // BlogPosting for Post/Paper
  if (isArticle(props.type)) {
    const imageUrl = getShareImageUrl(props)
    const blogPosting = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: props.title,
      isPartOf: { "@type": "WebSite", url: siteUrl, name: CONFIG.blog.title },
      isAccessibleForFree: true,
      description: props.description,
      url: props.url,
      mainEntityOfPage: props.url,
      inLanguage: lang,
      author: person,
      publisher: person,
      datePublished: props.date,
      dateModified: props.modifiedDate ?? props.date,
      image: imageUrl ? [imageUrl] : undefined,
      articleSection: props.category,
      keywords: props.tags?.length ? props.tags.join(", ") : undefined,
    }

    const trail = [
      { name: "Home", item: siteUrl },
      ...(props.category
        ? [
            {
              name: props.category,
              item: `${CONFIG.link}/category/${encodeURIComponent(props.category)}`,
            },
          ]
        : []),
      { name: props.title, item: props.url },
    ]
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: trail.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        ...entry,
      })),
    }

    return [websiteSchema, blogPosting, breadcrumb]
  }

  // WebPage for Page/others
  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: props.title,
    description: props.description,
    url: props.url,
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", url: siteUrl, name: CONFIG.blog.title },
    datePublished: props.date,
    dateModified: props.modifiedDate ?? props.date,
    publisher: person,
  }

  // If explicitly website
  if (props.type === "Website") {
    return websiteSchema
  }

  // Default include both WebSite and WebPage to give context
  return [websiteSchema, webPage]
}

const MetaConfig: React.FC<MetaConfigProps> = (props) => {
  const jsonLd = buildJsonLd(props)
  const imageUrl = getShareImageUrl(props)
  const modifiedDate = props.modifiedDate ?? props.date
  return (
    <Head>
      <title>{props.documentTitle ?? props.title}</title>
      <meta name="robots" content="follow, index, max-image-preview:large" />
      <meta charSet="UTF-8" />
      <meta name="description" content={props.description} />
      <link rel="canonical" href={props.url} />
      {/* og */}
      <meta
        property="og:type"
        content={isArticle(props.type) ? "article" : "website"}
      />
      <meta property="og:title" content={props.title} />
      <meta property="og:site_name" content={CONFIG.profile.name} />
      <meta property="og:description" content={props.description} />
      <meta property="og:url" content={props.url} />
      <meta property="og:locale" content={CONFIG.lang.replace("-", "_")} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
      {imageUrl && !props.image && (
        <meta
          property="og:image:alt"
          content={props.type === "Website" ? CONFIG.blog.title : props.title}
        />
      )}
      {/* twitter */}
      <meta name="twitter:title" content={props.title} />
      <meta name="twitter:description" content={props.description} />
      <meta
        name="twitter:card"
        content={imageUrl ? "summary_large_image" : "summary"}
      />
      {imageUrl && <meta name="twitter:image" content={imageUrl} />}
      {imageUrl && !props.image && (
        <meta
          name="twitter:image:alt"
          content={props.type === "Website" ? CONFIG.blog.title : props.title}
        />
      )}
      {/* post */}
      {isArticle(props.type) && (
        <>
          <meta property="article:published_time" content={props.date} />
          <meta property="article:modified_time" content={modifiedDate} />
          <meta property="article:author" content={siteUrl} />
          {props.category && (
            <meta property="article:section" content={props.category} />
          )}
          {props.tags?.map((tag) => (
            <meta
              property="article:tag"
              content={tag}
              key={`article:tag:${tag}`}
            />
          ))}
        </>
      )}
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
    </Head>
  )
}

export default MetaConfig
