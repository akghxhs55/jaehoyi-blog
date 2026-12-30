import styled from "@emotion/styled"
import Image from "next/image"
import Link from "next/link"
import { FiArrowUpRight } from "react-icons/fi"
import { AiOutlineHeart } from "react-icons/ai"
import { CONFIG } from "site.config"
import Category from "src/components/Category"
import Tag from "src/components/Tag"
import { formatDate } from "src/libs/utils"
import { getPostDate, toIsoDate } from "src/libs/utils/notion/postDate"
import { getNotionThumbnailUrl } from "src/libs/utils/notion/notionImageUrl"
import { surfaceColor } from "src/styles"
import { TPost } from "src/types"

type Props = {
  data: TPost
  priority?: boolean
  likeCount?: number
}

const PostCard: React.FC<Props> = ({ data, priority, likeCount }) => {
  const category = data.category?.[0]
  const thumbnailUrl = data.thumbnail
    ? getNotionThumbnailUrl(data.thumbnail, data.id, { optimize: true })
    : undefined

  return (
    <StyledWrapper>
      <article>
        {category && (
          <div className="category">
            <Category>{category}</Category>
          </div>
        )}
        {thumbnailUrl && (
          <div className="thumbnail">
            <Image
              src={thumbnailUrl}
              fill
              alt=""
              sizes="(max-width: 1023px) 96vw, (max-width: 1120px) 55vw, 625px"
              quality={70}
              css={{ objectFit: "cover" }}
              preload={priority}
            />
          </div>
        )}
        <div
          data-thumb={!!data.thumbnail}
          data-category={!!category}
          className="content"
        >
          <header className="top">
            <Link href={`/${data.slug}`} prefetch={false}>
              <h2>{data.title}</h2>
            </Link>
            <FiArrowUpRight aria-hidden="true" size={22} />
          </header>
          {data.summary && <p>{data.summary}</p>}
          <div className="date">
            <time className="content" dateTime={toIsoDate(getPostDate(data))}>
              {formatDate(getPostDate(data), CONFIG.lang)}
            </time>
            {typeof likeCount === "number" && (
              <div className="likes" aria-label="likes">
                <AiOutlineHeart size={14} />
                <span>{likeCount}</span>
              </div>
            )}
          </div>
          <div className="tags">
            {data.tags?.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        </div>
      </article>
    </StyledWrapper>
  )
}

export default PostCard

const StyledWrapper = styled.div`
  article {
    overflow: hidden;
    position: relative;
    margin-bottom: 1rem;
    border: 1px solid ${({ theme }) => theme.colors.surface0};
    border-radius: 1rem;
    background-color: ${surfaceColor};
    transition-property: box-shadow;
    transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
    transition-duration: 300ms;


    :hover,
    &:focus-within {
      border-color: ${({ theme }) => theme.colors.mauve};
      box-shadow:
        0 10px 15px -3px rgba(0, 0, 0, 0.1),
        0 4px 6px -2px rgba(0, 0, 0, 0.05);
    }
    > .category {
      position: absolute;
      top: 1rem;
      left: 1rem;
      z-index: 10;
    }

    > .thumbnail {
      position: relative;
      width: 100%;
      background-color: ${({ theme }) => theme.colors.mantle};
      padding-bottom: 66%;

      @media (min-width: 1024px) {
        padding-bottom: 50%;
      }
    }
    > .content {
      padding: 1.4rem;
      p {
        line-height: 1.65;
        margin: 0.25rem 0 0.85rem;
        color: ${({ theme }) => theme.colors.subtext1};
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
      }
      .top a::after {
        content: "";
        position: absolute;
        inset: 0;
      }
      .top a:focus-visible {
        outline-offset: 3px;
      }
      .top svg {
        flex: none;
        color: ${({ theme }) => theme.colors.mauve};
      }
      .tags a {
        position: relative;
      }
      .tags:empty {
        display: none;
      }
      .tags {
        flex-wrap: wrap;
        margin-top: 0.9rem;
      }

      &[data-thumb="false"] {
        padding-top: 3.5rem;
      }
      &[data-category="false"] {
        padding-top: 1.5rem;
      }
      > .top {
        display: flex;
        align-items: flex-start;
        gap: 1rem;
        justify-content: space-between;

        @media (min-width: 768px) {
          flex-direction: row;
          align-items: baseline;
        }
        h2 {
          margin-bottom: 0.5rem;
          font-size: 1.125rem;
          line-height: 1.75rem;
          font-weight: 700;
          overflow-wrap: anywhere;
          letter-spacing: -0.02em;

          cursor: pointer;

          @media (min-width: 768px) {
            font-size: 1.4rem;
            line-height: 1.75rem;
          }
        }
      }
      > .date {
        display: flex;
        margin-bottom: 0;
        gap: 0.5rem;
        align-items: center;
        .content {
          font-size: 0.875rem;
          line-height: 1.25rem;
          color: ${({ theme }) => theme.colors.subtext1};
          @media (min-width: 768px) {
            margin-left: 0;
          }
        }
        .likes {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.875rem;
          line-height: 1.25rem;
          color: ${({ theme }) => theme.colors.subtext1};
          svg {
            vertical-align: middle;
            transform: translateY(-1px);
          }
        }
      }
      > .tags {
        display: flex;
        gap: 0.5rem;
      }
    }
  }
`
