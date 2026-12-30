import styled from "@emotion/styled"

const FeedTitle = ({ title, count }: { title: string; count: number }) => (
  <Banner>
    <h1>{title}</h1>
    <p>글 {count}편</p>
  </Banner>
)
export default FeedTitle

const Banner = styled.header`
  background:
    linear-gradient(90deg, #2a294e 0%, transparent 70%),
    url(/dusk.svg) right center / cover;
  color: #fff;
  border-radius: 1.25rem;
  padding: 1.75rem;
  margin-bottom: 1rem;
  min-height: clamp(8rem, 22vw, 10.25rem);
  display: flex;
  flex-direction: column;
  justify-content: center;
  h1 {
    font-size: clamp(1.7rem, 4vw, 2.35rem);
    font-weight: 750;
    line-height: 1.2;
    max-width: 55%;
    overflow-wrap: anywhere;
    letter-spacing: -0.035em;
    text-shadow: 0 1px 6px #2a294e;
  }
  p {
    margin-top: 0.5rem;
    font-size: 0.95rem;
    color: #efeaff;
  }
  @media (max-width: 600px) {
    min-height: 7.75rem;
    padding: 1.25rem;
    background-size:
      cover,
      auto 100%;
  }
`
