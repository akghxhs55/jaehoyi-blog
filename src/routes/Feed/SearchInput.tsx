import styled from "@emotion/styled"
import { useRef, useState } from "react"
import { FiSearch } from "react-icons/fi"

type Props = {
  query: string
  count?: number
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
        <FiSearch aria-hidden="true" size={20} />
        <input
          ref={input}
          name="q"
          type="search"
          aria-label="Search posts"
          placeholder="Search Posts..."
          enterKeyHint="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
      <div className="results">
        <span role="status" aria-atomic="true">
          {query && count !== undefined && (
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
  margin-bottom: 1.25rem;
  form,
  .results {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  form {
    padding: 4px 4px 4px 1rem;
    border-radius: 1rem;
    background: ${({ theme }) => theme.colors.base};
  }
  form:focus-within,
  button:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.text};
    outline-offset: 2px;
  }
  input {
    flex: 1;
    min-width: 0;
    min-height: 36px;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 16px;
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
  form button {
    min-height: 36px;
    padding: 0 1rem;
    background: ${({ theme }) => theme.colors.surface0};
    color: ${({ theme }) => theme.colors.text};
    &:hover {
      background: ${({ theme }) =>
        `color-mix(in srgb, ${theme.colors.surface0}, ${theme.colors.surface1})`};
    }
  }
  .results {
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
