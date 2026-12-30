import { Global as _Global, css, useTheme } from "@emotion/react"
import { pretendard, hangul, symbols, extended } from "src/assets"
import { withAlpha } from "src/styles"
import { respondMobile } from "src/styles/media"

export const Global = () => {
  const theme = useTheme()

  return (
    <_Global
      styles={css`
        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            transition-duration: 0s !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
          }
        }
        html {
          scroll-padding-top: 4rem;
          font-size: 15px;
          -webkit-text-size-adjust: 100%;
        }

        body {
          margin: 0;
          padding: 0;
          color: ${theme.colors.text};
          background-color: ${theme.colors.mantle};
          font-family:
            ${pretendard.style.fontFamily}, ${hangul.style.fontFamily},
            ${symbols.style.fontFamily}, ${extended.style.fontFamily}, sans-serif;
          font-weight: ${pretendard.style.fontWeight};
          font-style: ${pretendard.style.fontStyle};
          line-height: 1.65;
        }

        /* Page documents have no card, so the page itself takes its color. */
        body:has([data-type="Page"]) {
          background-color: ${theme.colors.base};
        }

        * {
          color-scheme: ${theme.scheme};
          box-sizing: border-box;
        }

        ::selection {
          background-color: ${withAlpha(theme.colors.overlay2, 30)};
        }

        /* body raises specificity above nprogress.css, which loads later. */
        body #nprogress .bar {
          background: ${theme.colors.mauve};
        }

        body #nprogress .peg {
          box-shadow:
            0 0 10px ${theme.colors.mauve},
            0 0 5px ${theme.colors.mauve};
        }

        body #nprogress .spinner-icon {
          border-top-color: ${theme.colors.mauve};
          border-left-color: ${theme.colors.mauve};
        }

        h1,
        h2,
        h3,
        h4,
        h5,
        h6 {
          margin: 0;
          font-weight: inherit;
          font-style: inherit;
        }

        a {
          all: unset;
          cursor: pointer;
        }

        ul {
          padding: 0;
        }

        button {
          all: unset;
          cursor: pointer;
        }

        input:not([hidden]) {
          all: unset;
          box-sizing: border-box;
        }

        textarea {
          border: none;
          background-color: transparent;
          font-family: inherit;
          padding: 0;
          outline: none;
          resize: none;
          color: inherit;
        }

        hr {
          width: 100%;
          border: none;
          margin: 0;
          border-top: 1px solid ${theme.colors.surface1};
        }

        a:focus-visible,
        button:focus-visible,
        input:focus-visible,
        textarea:focus-visible {
          outline: 2px solid ${theme.colors.mauve};
          outline-offset: 2px;
          border-radius: 2px;
        }

        body:has(dialog[open]) {
          overflow: hidden;
        }
        body .medium-zoom-overlay,
        body .medium-zoom-image--opened {
          z-index: 1000;
        }
        @media (pointer: coarse) {
          body > div > header button,
          body > div > header a,
          main article a[href^="/tag/"],
          main article a[href^="/category/"] {
            position: relative;
          }
          body > div > header button::before,
          body > div > header a::before,
          main article a[href^="/tag/"]::before,
          main article a[href^="/category/"]::before {
            content: "";
            position: absolute;
            inset: 50% 0 auto;
            transform: translateY(-50%);
            min-height: 40px;
          }
        }
        ${respondMobile} {
          html {
            font-size: 14px;
          }
        }
      `}
    />
  )
}
