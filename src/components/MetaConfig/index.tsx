import { CONFIG } from "site.config"
import Head from "next/head"
import { TPostType } from "src/types"

export type MetaConfigProps = {
  title: string
  description: string
  type: "Website" | TPostType
  date?: string
  /** Defaults to `date`. */
  modifiedDate?: string
  image?: string
  url: string
}

const isArticle = (type: MetaConfigProps["type"]) =>
  type === "Post" || type === "Paper"

const ensureAbsoluteUrl = (pathOrUrl?: string) => {
  if (!pathOrUrl) return undefined
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`
  return `${CONFIG.link}${path}`
}

// JSON-LD sits in a script tag, where a "</script>" in a title would end it.
const serializeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c")

const buildJsonLd = (props: MetaConfigProps) => {
  const lang = CONFIG.lang
  const siteUrl = CONFIG.link
  const publisher = {
    "@type": "Organization",
    name: CONFIG.profile.name,
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: ensureAbsoluteUrl(CONFIG.profile.image),
    },
  }

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: CONFIG.blog.title,
    alternateName: CONFIG.blog.title !== CONFIG.profile.name ? CONFIG.profile.name : undefined,
    url: `${siteUrl}/`,
    inLanguage: lang,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
    publisher,
  }

  // BlogPosting for Post/Paper
  if (isArticle(props.type)) {
    const imageUrl = ensureAbsoluteUrl(props.image)
    const blogPosting = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: props.title,
      description: props.description,
      url: props.url,
      mainEntityOfPage: props.url,
      inLanguage: lang,
      author: { "@type": "Person", name: CONFIG.profile.name },
      publisher,
      datePublished: props.date,
      dateModified: props.modifiedDate ?? props.date,
      image: imageUrl ? [imageUrl] : undefined,
    }

    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: props.title, item: props.url },
      ],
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
    isPartOf: { "@type": "WebSite", url: `${siteUrl}/`, name: CONFIG.blog.title },
    datePublished: props.date,
    dateModified: props.modifiedDate ?? props.date,
    publisher,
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
  const imageUrl = ensureAbsoluteUrl(props.image)
  const modifiedDate = props.modifiedDate ?? props.date
  return (
    <Head>
      <title>{props.title}</title>
      <meta name="robots" content="follow, index" />
      <meta charSet="UTF-8" />
      <meta name="description" content={props.description} />
      <link rel="canonical" href={props.url} />
      {/* og */}
      <meta property="og:type" content={isArticle(props.type) ? "article" : "website"} />
      <meta property="og:title" content={props.title} />
      <meta property="og:site_name" content={CONFIG.profile.name} />
      <meta property="og:description" content={props.description} />
      <meta property="og:url" content={props.url} />
      {modifiedDate && <meta property="og:updated_time" content={modifiedDate} />}
      <meta property="og:locale" content={CONFIG.lang.replace("-", "_")} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
      {/* twitter */}
      <meta name="twitter:title" content={props.title} />
      <meta name="twitter:description" content={props.description} />
      <meta name="twitter:card" content="summary_large_image" />
      {imageUrl && <meta name="twitter:image" content={imageUrl} />}
      {/* post */}
      {isArticle(props.type) && (
        <>
          <meta property="article:published_time" content={props.date} />
          <meta property="article:modified_time" content={modifiedDate} />
          <meta property="article:author" content={CONFIG.profile.name} />
        </>
      )}
      {/* JSON-LD */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    </Head>
  )
}

export default MetaConfig
