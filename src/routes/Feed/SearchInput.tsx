import styled from "@emotion/styled"
import { useRef, useState } from "react"
import { Emoji } from "src/components/Emoji"

type Props = {
  query: string
  count: number
  onSearch: (value: string) => void
}

const SearchInput = ({ query, count, onSearch }: Props) => {
  const input = useRef<HTMLInputElement>(null)
  // Keep typing local to the form. Only a submitted query changes the feed.
  const [draft, setDraft] = useState(query)
  const [previous, setPrevious] = useState(query)
  if (previous !== query) {
    setPrevious(query)
    setDraft(query)
  }

  return (
    <StyledWrapper>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          onSearch(draft.trim())
        }}
      >
        <label htmlFor="feed-search">
          <span aria-hidden="true">
            <Emoji>🔎</Emoji>
          </span>{" "}
          Search
        </label>
        <input
          id="feed-search"
          ref={input}
          name="q"
          type="search"
          aria-label="Search posts"
          placeholder="Search Posts..."
          enterKeyHint="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </form>
      <div className="results">
        <span role="status" aria-atomic="true">
          {query && (
            <>
              <strong>
                {count} {count === 1 ? "result" : "results"}
              </strong>{" "}
              for “{query}”
            </>
          )}
        </span>
        {query && (
          <button
            type="button"
            onClick={() => {
              setDraft("")
              input.current?.focus()
              onSearch("")
            }}
          >
            Clear search
          </button>
        )}
      </div>
    </StyledWrapper>
  )
}

export default SearchInput

const StyledWrapper = styled.div`
  margin-bottom: 1rem;
  @media (min-width: 768px) {
    margin-bottom: 2rem;
  }
  label {
    display: block;
    padding: 0.25rem;
    margin-bottom: 0.75rem;
    cursor: text;
  }
  input {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 1.25rem;
    border: 0;
    border-radius: 1rem;
    background: ${({ theme }) => theme.colors.base};
    color: inherit;
    font: inherit;
    font-size: 16px;
    &:focus {
      outline: 2px solid ${({ theme }) => theme.colors.mauve};
      outline-offset: 2px;
      border-radius: 1rem;
    }
  }
  input::placeholder {
    color: ${({ theme }) => theme.colors.subtext1};
    opacity: 1;
  }
  button {
    flex: none;
    min-height: 44px;
    cursor: pointer;
    border: 0;
    border-radius: 0.75rem;
    font: inherit;
    font-weight: 600;
  }
  .results {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    justify-content: space-between;
    font-size: 0.875rem;
    overflow-wrap: anywhere;
    &:has(button) {
      margin-top: 0.5rem;
    }
  }
  .results button {
    background: transparent;
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`
