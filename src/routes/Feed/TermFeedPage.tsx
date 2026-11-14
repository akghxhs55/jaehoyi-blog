import { CONFIG } from "site.config"
import MetaConfig from "src/components/MetaConfig"
import Feed from "."
import { FeedTermKind, TermFeedPageProps } from "./feedData"

const COPY = {
  tag: {
    label: "태그",
    describe: (term: string) => `${term} 태그로 분류된`,
  },
  category: {
    label: "카테고리",
    describe: (term: string) => `${term} 카테고리에 속한`,
  },
}

type Props = TermFeedPageProps & {
  kind: FeedTermKind
  term: string
}

/** The feed of one tag or category, shared by its first and numbered pages. */
const TermFeedPage: React.FC<Props> = ({
  kind,
  term,
  posts,
  allTags,
  categoryPosts,
  currentPage,
}) => {
  const { label, describe } = COPY[kind]
  const isFirstPage = currentPage === 1
  const pageLabel = isFirstPage ? "" : ` ${currentPage}페이지`
  const basePath = `/${kind}/${encodeURIComponent(term)}`

  return (
    <>
      <MetaConfig
        title={`${term} ${label} 글${pageLabel} | ${CONFIG.blog.title}`}
        description={`${describe(term)} ${CONFIG.blog.title}의 글 목록${pageLabel}입니다.`}
        type="Website"
        url={`${CONFIG.link}${basePath}${isFirstPage ? "" : `/page/${currentPage}`}`}
      />
      <Feed
        posts={posts}
        allTags={allTags}
        categoryPosts={categoryPosts}
        heading={`${term} ${label} 글`}
      />
    </>
  )
}

export default TermFeedPage
