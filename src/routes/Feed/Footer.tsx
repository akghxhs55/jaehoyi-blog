import { CONFIG } from "site.config"
import React from "react"
import styled from "@emotion/styled"

const Footer: React.FC = () => {
  const year = new Date().getFullYear()
  const since = CONFIG.since || year

  return (
    <StyledWrapper>
      <a
        href={`https://github.com/${CONFIG.profile.github}`}
        target="_blank"
        rel="noreferrer"
      >
        © {CONFIG.profile.name} {since === year ? year : `${since} - ${year}`}
      </a>
    </StyledWrapper>
  )
}

export default Footer

const StyledWrapper = styled.div`
  a {
    margin-top: 0.75rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    color: ${({ theme }) => theme.colors.subtext1};
  }
`
