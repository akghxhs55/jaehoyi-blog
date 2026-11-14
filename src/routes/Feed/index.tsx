import styled from "@emotion/styled"
import Head from "next/head"
import { useRouter } from "next/router"
import { useState } from "react"
import { CONFIG } from "site.config"
import Pagination from "src/components/Pagination"
import { DEFAULT_CATEGORY } from "src/constants"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { paginate, parsePage } from "src/libs/utils/pagination"
import { TPost } from "src/types"
import ContactCard from "./ContactCard"
import { FeedHeader } from "./FeedHeader"
import { filterFeedPosts } from "./filterFeedPosts"
import Footer from "./Footer"
import MobileProfileCard from "./MobileProfileCard"
import PostList from "./PostList"
import ProfileCard from "./ProfileCard"
import SearchInput from "./SearchInput"
import TagList from "./TagList"
import useTagMode from "./useTagMode"

const HEADER_HEIGHT = 73

type Props = {
  posts: TPost[]
  allTags: string[]
  categoryPosts?: TPost[]
  /** The page's main heading, which only screen readers and crawlers see. */
  heading?: string
}

const Feed: React.FC<Props> = ({
  posts,
  allTags,
  categoryPosts = posts,
  heading = CONFIG.blog.title,
}) => {
  const router = useRouter()
  const { tag, category, order } = router.query
  const q = typeof router.query.q === "string" ? router.query.q : ""
  const [tagMode, toggleTagMode] = useTagMode()

  // Keep input value in sync with the current query param, but do not live-filter
  const [inputQ, setInputQ] = useState(q)
  const [prevQ, setPrevQ] = useState(q)
  if (q !== prevQ) {
    setPrevQ(q)
    setInputQ(q)
  }

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    router.push(
      getFeedHref({ ...router.query, q: inputQ.trim() || undefined })
    )
  }

  const {
    items: visiblePosts,
    currentPage,
    totalPages,
  } = paginate(
    filterFeedPosts({
      posts,
      q,
      tag,
      category: typeof category === "string" ? category : DEFAULT_CATEGORY,
      order: order === "asc" ? "asc" : "desc",
      tagMode,
    }),
    parsePage(router.query.page) ?? 1
  )

  return (
    <>
      {q && (
        <Head>
          <meta name="robots" content="noindex,follow" />
        </Head>
      )}
      <StyledWrapper>
        <div
          className="lt"
          css={{
            height: `calc(100vh - ${HEADER_HEIGHT}px)`,
          }}
        >
          <TagList allTags={allTags} tagMode={tagMode} onToggleTagMode={toggleTagMode} />
        </div>
        <div className="mid">
          <h1 className="heading">{heading}</h1>
          <MobileProfileCard />
          <SearchInput
            value={inputQ}
            onChange={(e) => setInputQ(e.target.value)}
            onSubmit={handleSearch}
          />
          <div className="tags">
            <TagList allTags={allTags} tagMode={tagMode} onToggleTagMode={toggleTagMode} />
          </div>
          <FeedHeader posts={categoryPosts} />
          <PostList posts={visiblePosts} />
          <Pagination currentPage={currentPage} totalPages={totalPages} />
          <div className="footer">
            <Footer />
          </div>
        </div>
        <div
          className="rt"
          css={{
            height: `calc(100vh - ${HEADER_HEIGHT}px)`,
          }}
        >
          <ProfileCard />
          <ContactCard />
          <div className="footer">
            <Footer />
          </div>
        </div>
      </StyledWrapper>
    </>
  )
}

export default Feed

const StyledWrapper = styled.div`
  grid-template-columns: repeat(12, minmax(0, 1fr));

  padding: 2rem 0;
  display: grid;
  gap: 1.5rem;

  @media (max-width: 768px) {
    display: block;
    padding: 0.5rem 0;
  }

  > .lt {
    display: none;
    overflow: scroll;
    position: sticky;
    grid-column: span 2 / span 2;
    top: ${HEADER_HEIGHT - 10}px;

    scrollbar-width: none;
    -ms-overflow-style: none;
    &::-webkit-scrollbar {
      display: none;
    }

    @media (min-width: 1024px) {
      display: block;
    }
  }

  > .mid {
    grid-column: span 12 / span 12;

    @media (min-width: 1024px) {
      grid-column: span 7 / span 7;
    }

    > .heading {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    > .tags {
      display: block;

      @media (min-width: 1024px) {
        display: none;
      }
    }

    > .footer {
      padding-bottom: 2rem;
      @media (min-width: 1024px) {
        display: none;
      }
    }
  }

  > .rt {
    scrollbar-width: none;
    -ms-overflow-style: none;
    &::-webkit-scrollbar {
      display: none;
    }

    display: none;
    overflow: scroll;
    position: sticky;
    top: ${HEADER_HEIGHT - 10}px;

    @media (min-width: 1024px) {
      display: block;
      grid-column: span 3 / span 3;
    }

    .footer {
      padding-top: 1rem;
    }
  }
`
