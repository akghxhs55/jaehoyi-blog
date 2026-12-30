import styled from "@emotion/styled"
import { DEFAULT_CATEGORY } from "src/constants"
import { colors } from "src/styles"
import Link from "next/link"
import { COLOR_SET } from "./constants"

const getCategoryColor = (name: string) => {
  const sum = Array.from(name).reduce(
    (total, char) => total + (char.codePointAt(0) ?? 0),
    0
  )
  return COLOR_SET[sum % COLOR_SET.length]
}

const getCategoryHref = (name: string) =>
  name === DEFAULT_CATEGORY ? "/" : `/category/${encodeURIComponent(name)}`

type Props = {
  children: string
  readOnly?: boolean
}

const Category: React.FC<Props> = ({ readOnly = false, children }) => {
  return (
    <StyledWrapper
      css={{
        backgroundColor: getCategoryColor(children),
        cursor: readOnly ? "default" : "pointer",
      }}
    >
      {readOnly ? (
        children
      ) : (
        <Link href={getCategoryHref(children)} prefetch={false}>
          {children}
        </Link>
      )}
    </StyledWrapper>
  )
}

export default Category

const StyledWrapper = styled.div`
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
  border-radius: 9999px;
  width: fit-content;
  font-size: 0.875rem;
  line-height: 1.25rem;
  opacity: 0.9;
  color: ${colors.dark.crust};
`
