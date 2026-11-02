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
      <Header />
      <StyledMain>
        {children}
        <Analytics />
      </StyledMain>
    </ThemeProvider>
  )
}

export default RootLayout

const StyledMain = styled.main`
  margin: 0 auto;
  width: 100%;
  max-width: 1120px;
  padding: 0 1rem;
`
