import { GetStaticPaths, GetStaticProps, NextPage } from "next"
import { CONFIG } from "site.config"
import MetaConfig from "src/components/MetaConfig"
import Feed from "src/routes/Feed"
import { FeedPageProps, getListFeedProps } from "src/routes/Feed/feedData"

type Props = FeedPageProps & {
  currentPage: number
}

const PaginatedPage: NextPage<Props> = ({ currentPage, ...props }) => (
  <>
    <MetaConfig
      title={
        // The first page is the home page, which is its canonical URL.
        currentPage === 1
          ? CONFIG.blog.title
          : `글 목록 ${currentPage}페이지 | ${CONFIG.blog.title}`
      }
      description={CONFIG.blog.description}
      type="Website"
      url={
        currentPage === 1 ? CONFIG.link : `${CONFIG.link}/page/${currentPage}`
      }
    />
    <Feed currentPage={currentPage} {...props} />
  </>
)

export const getStaticPaths: GetStaticPaths = async () => {
  const first = await getListFeedProps({ page: "1" })
  const count = "props" in first ? (await first.props).totalPages : 0
  const paths = Array.from({ length: Math.min(5, count) }, (_, i) => ({
    params: { page: String(i + 1) },
  }))
  return { paths, fallback: "blocking" }
}

export const getStaticProps: GetStaticProps<Props> = ({ params }) =>
  getListFeedProps(params)

export default PaginatedPage
