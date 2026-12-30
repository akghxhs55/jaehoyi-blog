import styled from "@emotion/styled"
import Image from "next/image"
import { CONFIG } from "site.config"
import Tag from "src/components/Tag"
import { formatDate } from "src/libs/utils"
import { getPostDate, toIsoDate } from "src/libs/utils/notion/postDate"
import { TPost } from "src/types"

type Props = {
  data: TPost
}

const PostHeader: React.FC<Props> = ({ data }) => {
  const author = data.author?.[0]

  return (
    <StyledWrapper>
      <h1 className="title">{data.title}</h1>
      {data.type[0] !== "Paper" && (
        <div className="meta">
          <div className="top">
            {author?.name && (
              <>
                <div className="author">
                  <Image
                    css={{ borderRadius: "50%" }}
                    src={author.profile_photo || CONFIG.profile.image}
                    alt=""
                    width={24}
                    height={24}
                    sizes="24px"
                  />
                  <div>{author.name}</div>
                </div>
                <div className="hr"></div>
              </>
            )}
            <time className="date" dateTime={toIsoDate(getPostDate(data))}>
              {formatDate(getPostDate(data), CONFIG.lang)}
            </time>
          </div>
          <div className="mid">
            {data.tags && (
              <div className="tags">
                {data.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </StyledWrapper>
  )
}

export default PostHeader

const StyledWrapper = styled.header`
  padding-bottom: 0.75rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.surface0};
  .title {
    overflow-wrap: anywhere;
    letter-spacing: -0.035em;
    font-size: clamp(1.95rem, 4vw, 2.75rem);
    line-height: 1.24;
    font-weight: 700;
  }
  .meta {
    margin-top: 1rem;
    color: ${({ theme }) => theme.colors.subtext1};
    > .top {
      display: flex;
      margin-bottom: 0.75rem;
      gap: 0.75rem;
      align-items: center;
      .author {
        display: flex;
        gap: 0.5rem;
        align-items: center;
      }
      .hr {
        margin-top: 0.25rem;
        margin-bottom: 0.25rem;
        align-self: stretch;
        width: 1px;
        background-color: ${({ theme }) => theme.colors.subtext1};
      }
      .date {
        margin-right: 0.5rem;

        @media (min-width: 768px) {
          margin-left: 0;
        }
      }
    }
    > .mid {
      display: flex;
      margin-bottom: 1rem;
      align-items: center;
      .tags {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        max-width: 100%;
      }
    }
  }
`
