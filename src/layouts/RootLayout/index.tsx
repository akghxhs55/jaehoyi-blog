import styled from "@emotion/styled"
import dynamic from "next/dynamic"
import { ReactNode } from "react"
import useScheme, { useSchemeSync } from "src/hooks/useScheme"
import Scripts from "src/layouts/RootLayout/Scripts"
import Header from "./Header"
import { ThemeProvider } from "./ThemeProvider"
import useGtagEffect from "./useGtagEffect"

const Analytics = dynamic(
  () => import("@vercel/analytics/next").then((mod) => mod.Analytics),
  { ssr: false }
)

type Props = {
  children: ReactNode
}

const RootLayout = ({ children }: Props) => {
  const [scheme] = useScheme()
  useSchemeSync()
  useGtagEffect()

  return (
    <ThemeProvider scheme={scheme}>
      <Scripts />
      <Skip href="#main">Skip to content</Skip>
      <Header />
      <StyledMain id="main" tabIndex={-1}>
        {children}
        <Analytics />
      </StyledMain>
    </ThemeProvider>
  )
}

export default RootLayout

const Skip = styled.a`
  position: fixed;
  left: 1rem;
  top: 1rem;
  z-index: 10000;
  padding: 0.75rem;
  border-radius: 0.5rem;
  background: ${({ theme }) => theme.colors.base};
  &:not(:focus) {
    transform: translateY(-200%);
  }
`

const StyledMain = styled.main`
  margin: 0 auto;
  width: 100%;
  max-width: 1120px;
  padding: 0 1rem;
`
