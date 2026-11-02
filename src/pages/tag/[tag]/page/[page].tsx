import { GetStaticPaths, GetStaticProps, NextPage } from "next"
import {
  getTermFeedPaths,
  getTermFeedProps,
  TermFeedPageProps,
} from "src/routes/Feed/feedData"
import TermFeedPage from "src/routes/Feed/TermFeedPage"

type Props = TermFeedPageProps & { tag: string }

const TagPagedPage: NextPage<Props> = ({ tag, ...props }) => (
  <TermFeedPage kind="tag" term={tag} {...props} />
)

export const getStaticPaths: GetStaticPaths = () =>
  getTermFeedPaths("tag", { page: "1" })

export const getStaticProps: GetStaticProps<Props> = ({ params }) =>
  getTermFeedProps("tag", params)

export default TagPagedPage
