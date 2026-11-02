import { Theme } from "@emotion/react"

/** Background of cards and other surfaces raised above the page. */
export const surfaceColor = ({ theme }: { theme: Theme }) =>
  theme.scheme === "light" ? "white" : theme.colors.gray4
