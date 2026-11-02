import styled from "@emotion/styled"

export const StyledWrapper = styled.div`
  /* Normalize Notion base size to follow our root rem scale */
  .notion {
    font-size: 1rem !important; /* 15px desktop, 14px mobile via html rem */
    line-height: 1.72;
  }

  /* // TODO: why render? */
  .notion-collection-page-properties {
    display: none !important;
  }
  .notion-page {
    padding: 0;
  }
  .notion-list {
    width: 100%;
  }
  .notion-list-disc li {
    padding-top: 1px;
    padding-bottom: 1px;
  }

  /* Keep inline formatting authored in Notion visually distinct from body text. */
  .notion b,
  .notion strong {
    font-weight: 700;
  }
  .notion em,
  .notion i {
    font-style: italic;
  }
  .notion s,
  .notion del {
    text-decoration: line-through;
  }
  .notion .notion-inline-underscore,
  .notion u {
    text-decoration: underline;
  }

  /*
   * Notion convention: purple text background means spoiler.
   * Hover reveals it temporarily; click, Enter, or Space keeps it revealed.
   */
  span.notion-purple_background.notion-spoiler {
    cursor: pointer;
    background-color: rgba(148, 163, 184, 0.26) !important;
    border-radius: 0.2em;
    color: rgba(100, 116, 139, 0.72) !important;
    filter: blur(0.22em);
    user-select: none;
    transition: background-color 160ms ease, color 160ms ease, filter 160ms ease;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  span.notion-purple_background.notion-spoiler * {
    color: inherit !important;
  }
  span.notion-purple_background.notion-spoiler:hover,
  span.notion-purple_background.notion-spoiler:focus-visible,
  span.notion-purple_background.notion-spoiler.is-revealed {
    background-color: transparent !important;
    color: inherit !important;
    filter: none;
    user-select: text;
  }
  span.notion-purple_background.notion-spoiler:hover *,
  span.notion-purple_background.notion-spoiler:focus-visible *,
  span.notion-purple_background.notion-spoiler.is-revealed * {
    color: inherit !important;
  }
  span.notion-purple_background.notion-spoiler:focus-visible {
    outline: 2px solid rgba(100, 116, 139, 0.8);
    outline-offset: 2px;
  }

  /*
   * Notion can leave block_page_width enabled on images moved into columns.
   * react-notion-x then combines the narrow column width with the image's
   * original fixed height and object-fit: cover, which crops the image.
   */
  .notion-column .notion-asset-wrapper-image > div {
    height: auto !important;
  }
  .notion-column .notion-asset-wrapper-image img {
    height: auto;
    object-fit: contain !important;
  }

  /* Code block copy button sizing and layout */
  .notion-code {
    position: relative;
    overflow: visible;
  }
  .notion-code.has-horizontal-scroll {
    padding-bottom: 0.55em;
  }
  .notion-code.has-horizontal-scroll > code {
    padding-bottom: 0.35em;
  }
  .notion-code > code {
    display: block;
    max-width: 100%;
    padding-right: 1.75rem; /* reserve space under the floating copy button */
    overflow-x: auto; /* keep horizontal scrolling separate from the floating button */
    scrollbar-color: rgba(148, 163, 184, 0.55) transparent;
    scrollbar-width: thin;
  }
  .notion-code > code::-webkit-scrollbar {
    height: 6px;
  }
  .notion-code > code::-webkit-scrollbar-track {
    background: transparent;
  }
  .notion-code > code::-webkit-scrollbar-thumb {
    background: rgba(148, 163, 184, 0.38);
    border-radius: 999px;
  }
  .notion-code > code::-webkit-scrollbar-thumb:hover {
    background: rgba(148, 163, 184, 0.62);
  }
  .notion-code .notion-code-copy,
  .notion-code .notion-code-copy-button {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }
  /* Icon size inside the button */
  .notion-code .notion-code-copy svg,
  .notion-code .notion-code-copy-button svg {
    width: 13px;
    height: 13px;
  }
  .notion-code .notion-code-copy-button[data-copied="true"] svg {
    display: none;
  }
  .notion-code .notion-code-copy-button[data-copied="true"]::after {
    content: "";
    width: 5px;
    height: 9px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: translateY(-2px) rotate(45deg);
  }
  .notion-code .notion-code-copy-tooltip {
    display: none;
  }
`
