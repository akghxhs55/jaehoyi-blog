import styled from "@emotion/styled"
import Head from "next/head"
import { useRouter } from "next/router"
import { CONFIG } from "site.config"
import Pagination from "src/components/Pagination"
import { useQuery } from "@tanstack/react-query"
import { getFeedHref } from "src/libs/utils/feedUrl"
import type { FeedPageProps } from "./feedData"
import type { FeedSlice } from "./feedSlice"
import ContactCard from "./ContactCard"
import { FeedHeader } from "./FeedHeader"

import Footer from "./Footer"
import PostList from "./PostList"
import ProfileCard from "./ProfileCard"
import SearchInput from "./SearchInput"
import TagList from "./TagList"
import useTagMode from "./useTagMode"

const HEADER_HEIGHT = 73

type Props = FeedPageProps & { heading?: string }

const Feed: React.FC<Props> = ({
  allTags,
  categories,
  heading = CONFIG.blog.title,
  ...initial
}) => {
  const router = useRouter()
  const { tag, category, order, page } = router.query
  const q = typeof router.query.q === "string" ? router.query.q : ""
  const [tagMode, toggleTagMode] = useTagMode()
  // A canonical route already contains its own page. Only request extra data
  // for filters or sorting that cannot be pre-rendered.
  const filtered = Boolean(
    q ||
    order === "asc" ||
    (tag && !router.pathname.startsWith("/tag/")) ||
    (category && !router.pathname.startsWith("/category/"))
  )
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({
    q,
    tag,
    category,
    order,
    page,
    tagMode,
  })) {
    for (const item of [value ?? []].flat()) if (item) params.append(key, item)
  }
  const url = "/api/feed?" + params
  const { data, isPending, isError } = useQuery<FeedSlice>({
    queryKey: ["feed", url],
    enabled: filtered,
    staleTime: 60000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error("Could not load posts")
      return response.json()
    },
  })
  const { posts, currentPage, totalPages, count } =
    filtered && data ? data : initial

  return (
    <>
      {filtered && (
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
          <TagList
            allTags={allTags}
            tagMode={tagMode}
            onToggleTagMode={toggleTagMode}
          />
        </div>
        <div className="mid">
          <h1 className="heading">{heading}</h1>
          <SearchInput
            query={q}
            count={filtered && !data ? undefined : count}
            onSearch={(value) =>
              router.push(
                getFeedHref({ ...router.query, q: value || undefined })
              )
            }
          />
          <div className="tags">
            <TagList
              allTags={allTags}
              tagMode={tagMode}
              onToggleTagMode={toggleTagMode}
            />
          </div>
          <FeedHeader categories={categories} />
          {filtered && isError ? (
            <p role="alert">Could not load posts. Try again.</p>
          ) : filtered && isPending ? (
            <p>Loading posts…</p>
          ) : (
            <>
              <PostList posts={posts} />
              <Pagination currentPage={currentPage} totalPages={totalPages} />
            </>
          )}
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
    min-width: 0;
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
