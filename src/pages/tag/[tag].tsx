import { GetStaticPaths, GetStaticProps, NextPage } from "next"
import {
  getTermFeedPaths,
  getTermFeedProps,
  TermFeedPageProps,
} from "src/routes/Feed/feedData"
import TermFeedPage from "src/routes/Feed/TermFeedPage"

type Props = TermFeedPageProps & { tag: string }

const TagPage: NextPage<Props> = ({ tag, ...props }) => (
  <TermFeedPage kind="tag" term={tag} {...props} />
)

export const getStaticPaths: GetStaticPaths = () => getTermFeedPaths("tag")

export const getStaticProps: GetStaticProps<Props> = ({ params }) =>
  getTermFeedProps("tag", params)

export default TagPage
