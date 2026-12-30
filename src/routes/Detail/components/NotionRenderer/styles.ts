import { Theme } from "@emotion/react"
import styled from "@emotion/styled"
import { Colors, withAlpha } from "src/styles"

/** Catppuccin stand-ins for the color names Notion offers. */
const NOTION_COLORS: Record<string, keyof Colors> = {
  red: "red",
  pink: "pink",
  blue: "blue",
  purple: "mauve",
  teal: "teal",
  green: "green",
  yellow: "yellow",
  orange: "peach",
  brown: "rosewater",
  gray: "overlay2",
}

const notionPalette = ({ colors }: Theme) =>
  Object.entries(NOTION_COLORS)
    .map(
      ([name, color]) => `
        --notion-${name}: ${colors[color]};
        --notion-${name}_background: ${withAlpha(colors[color], 20)};
        --notion-${name}_background_co: ${withAlpha(colors[color], 8)};
        --notion-item-${name}: ${withAlpha(colors[color], 20)};
        --notion-item-text-${name}: ${colors.text};
        --notion-item-bullet-${name}: ${colors[color]};
      `
    )
    .join("")

export const StyledWrapper = styled.div`
  /*
   * Replaces the variables react-notion-x defines for its own light and dark
   * modes. Its dark mode also sets several of them on inner elements.
   */
  .notion,
  .dark-mode {
    --fg-color: ${({ theme }) => theme.colors.text};
    --fg-color-0: ${({ theme }) => withAlpha(theme.colors.text, 9)};
    --fg-color-1: ${({ theme }) => withAlpha(theme.colors.text, 16)};
    --fg-color-2: ${({ theme }) => withAlpha(theme.colors.text, 40)};
    --fg-color-3: ${({ theme }) => withAlpha(theme.colors.text, 60)};
    --fg-color-4: ${({ theme }) => theme.colors.text};
    --fg-color-5: ${({ theme }) => theme.colors.surface1};
    --fg-color-6: ${({ theme }) => withAlpha(theme.colors.text, 80)};
    --fg-color-7: ${({ theme }) => withAlpha(theme.colors.text, 50)};
    --fg-color-icon: ${({ theme }) => theme.colors.text};

    --bg-color: ${({ theme }) => theme.colors.base};
    --bg-color-0: ${({ theme }) => theme.colors.surface0};
    --bg-color-1: ${({ theme }) => theme.colors.mantle};
    --bg-color-2: ${({ theme }) => theme.colors.mantle};

    --select-color-0: ${({ theme }) => theme.colors.blue};
    --select-color-1: ${({ theme }) => withAlpha(theme.colors.overlay2, 30)};
    --select-color-2: ${({ theme }) => theme.colors.surface0};

    --notion-item-default: ${({ theme }) => theme.colors.surface0};
    --notion-item-text-default: ${({ theme }) => theme.colors.text};
    --notion-item-bullet-default: ${({ theme }) => theme.colors.overlay2};

    ${({ theme }) => notionPalette(theme)}
  }

  /* Colors react-notion-x hard-codes instead of reading from its variables. */
  .notion-link {
    color: ${({ theme }) => theme.colors.blue};
    opacity: 1;
  }
  .notion-inline-code {
    color: ${({ theme }) => theme.colors.red};
  }
  .notion-url-path {
    color: ${({ theme }) => theme.colors.subtext0};
  }
  .notion-button,
  .notion-button-inner,
  .notion-collection-view-tabs-content-item {
    color: ${({ theme }) => theme.colors.text};
  }
  .notion-collection-view-dropdown-content {
    background: ${({ theme }) => theme.colors.base};
  }
  .notion-collection-view-tabs-content-item-active {
    border-bottom-color: ${({ theme }) => theme.colors.mauve};
  }

  /* Article body size: 17px desktop, ~16px mobile (via html rem 15px / 14px) */
  .notion {
    font-size: 1.125rem !important;
    line-height: 1.75;
  }

  .notion .notion-h1,
  .notion .notion-h2,
  .notion .notion-h3 {
    line-height: 1.4;
    letter-spacing: -0.025em;
    overflow-wrap: anywhere;
  }
  .notion .notion-h1 {
    font-size: 1.55em;
  }
  .notion .notion-h2 {
    font-size: 1.35em;
  }
  .notion .notion-h3 {
    font-size: 1.16em;
  }
  .notion .notion-text {
    line-height: 1.85;
  }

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
    background-color: ${({ theme }) => withAlpha(theme.colors.overlay2, 26)} !important;
    border-radius: 0.2em;
    color: ${({ theme }) => theme.colors.text} !important;
    filter: blur(0.22em);
    user-select: none;
    transition:
      background-color 160ms ease,
      color 160ms ease,
      filter 160ms ease;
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
    outline: 2px solid ${({ theme }) => theme.colors.overlay2};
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

  /* Prism's layout defaults; its bundled themes only come with fixed colors. */
  code[class*="language-"],
  pre[class*="language-"] {
    color: ${({ theme }) => theme.colors.text};
    font-family: Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace;
    font-size: 1em;
    text-align: left;
    white-space: pre;
    word-spacing: normal;
    word-break: normal;
    overflow-wrap: normal;
    line-height: 1.5;
    tab-size: 4;
    hyphens: none;
  }
  pre[class*="language-"] {
    padding: 1em;
    margin: 0.5em 0;
    overflow: auto;
  }

  /* Follows the syntax section of the Catppuccin style guide. */
  .token.comment,
  .token.block-comment,
  .token.prolog,
  .token.doctype,
  .token.cdata,
  .token.punctuation {
    color: ${({ theme }) => theme.colors.overlay2};
  }
  .token.keyword,
  .token.atrule,
  .token.selector,
  .token.important {
    color: ${({ theme }) => (theme.scheme === "light" ? "#7432ce" : theme.colors.mauve)};
  }
  .token.string,
  .token.char,
  .token.attr-value,
  .token.inserted {
    color: ${({ theme }) => theme.colors.green};
  }
  .token.regex {
    color: ${({ theme }) => theme.colors.pink};
  }
  .token.number,
  .token.boolean,
  .token.constant,
  .token.symbol {
    color: ${({ theme }) => (theme.scheme === "light" ? "#a23c06" : theme.colors.peach)};
  }
  .token.operator,
  .token.entity,
  .token.url {
    color: ${({ theme }) => theme.colors.sky};
  }
  .token.function,
  .token.function-name {
    color: ${({ theme }) => theme.colors.blue};
  }
  .token.class-name,
  .token.attr-name {
    color: ${({ theme }) => theme.colors.yellow};
  }
  .token.tag,
  .token.builtin,
  .token.deleted {
    color: ${({ theme }) => theme.colors.red};
  }
  .token.namespace,
  .token.property {
    color: ${({ theme }) => theme.colors.lavender};
  }
  .token.variable {
    color: ${({ theme }) => theme.colors.maroon};
  }
  .token.important,
  .token.bold {
    font-weight: bold;
  }
  .token.italic {
    font-style: italic;
  }
  .token.entity {
    cursor: help;
  }

  .code-tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font: 600 13px/1.4 system-ui;
    color: ${({ theme }) => theme.colors.subtext1};
    padding-right: 44px;
    margin: -0.7rem 0 0.5rem;
    white-space: normal;
    button {
      padding: 0 0.8rem;
      min-height: 44px;
    }
    button[aria-pressed="true"] {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }
  .notion-code.wrap-code > code,
  .notion-code.wrap-code > code * {
    white-space: pre-wrap !important;
    overflow-wrap: anywhere;
  }
  .medium-zoom-image:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.mauve};
  }
  .notion-code > .notion-code-copy {
    opacity: 1;
    visibility: visible;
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
    padding-right: 0;
    overflow-x: auto; /* keep horizontal scrolling separate from the floating button */
    scrollbar-color: ${({ theme }) => withAlpha(theme.colors.overlay2, 55)}
      transparent;
    scrollbar-width: thin;
  }
  .notion-code > code::-webkit-scrollbar {
    height: 6px;
  }
  .notion-code > code::-webkit-scrollbar-track {
    background: transparent;
  }
  .notion-code > code::-webkit-scrollbar-thumb {
    background: ${({ theme }) => withAlpha(theme.colors.overlay2, 40)};
    border-radius: 999px;
  }
  .notion-code > code::-webkit-scrollbar-thumb:hover {
    background: ${({ theme }) => withAlpha(theme.colors.overlay2, 60)};
  }
  .notion-code .notion-code-copy,
  .notion-code .notion-code-copy-button {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 36px;
    height: 36px;
    @media (pointer: coarse) {
      width: 44px;
      height: 44px;
    }
    padding: 0;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
  }
  .notion-code .notion-code-copy-button {
    color: ${({ theme }) => theme.colors.text};
    background-color: ${({ theme }) => theme.colors.surface0};
    border-color: ${({ theme }) => theme.colors.surface1};
    box-shadow: none;
  }
  .notion-code .notion-code-copy-button:hover,
  .notion-code .notion-code-copy-button:active {
    background-color: ${({ theme }) => theme.colors.surface1};
    border-color: ${({ theme }) => theme.colors.surface2};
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
