import { GetStaticProps, NextPage } from "next"
import { CONFIG } from "site.config"
import MetaConfig from "src/components/MetaConfig"
import Feed from "src/routes/Feed"
import { FeedPageProps, getHomeFeedProps } from "src/routes/Feed/feedData"

const HomePage: NextPage<FeedPageProps> = (props) => (
  <>
    <MetaConfig
      title={CONFIG.blog.title}
      description={CONFIG.blog.description}
      type="Website"
      url={CONFIG.link}
    />
    <Feed {...props} />
  </>
)

export const getStaticProps: GetStaticProps<FeedPageProps> = () =>
  getHomeFeedProps()

export default HomePage
