import { GetStaticPaths, GetStaticProps, NextPage } from "next"
import {
  getTermFeedPaths,
  getTermFeedProps,
  TermFeedPageProps,
} from "src/routes/Feed/feedData"
import TermFeedPage from "src/routes/Feed/TermFeedPage"

type Props = TermFeedPageProps & { category: string }

const CategoryPage: NextPage<Props> = ({ category, ...props }) => (
  <TermFeedPage kind="category" term={category} {...props} />
)

export const getStaticPaths: GetStaticPaths = () => getTermFeedPaths("category")

export const getStaticProps: GetStaticProps<Props> = ({ params }) =>
  getTermFeedProps("category", params)

export default CategoryPage
