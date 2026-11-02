import { CONFIG } from "site.config"
import MetaConfig from "src/components/MetaConfig"
import CustomError from "src/routes/Error"

const NotFoundPage = () => (
  <>
    <MetaConfig
      title={CONFIG.blog.title}
      description={CONFIG.blog.description}
      type="Website"
      url={CONFIG.link}
    />
    <CustomError />
  </>
)

export default NotFoundPage
