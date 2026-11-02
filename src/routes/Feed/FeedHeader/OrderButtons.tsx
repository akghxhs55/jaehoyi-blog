import styled from "@emotion/styled"
import Link from "next/link"
import { useRouter } from "next/router"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { FeedOrder } from "src/types"

const ORDERS: { value: FeedOrder; label: string }[] = [
  { value: "desc", label: "Desc" },
  { value: "asc", label: "Asc" },
]

const OrderButtons: React.FC = () => {
  const router = useRouter()
  const currentOrder = router.query.order === "asc" ? "asc" : "desc"

  return (
    <StyledWrapper>
      {ORDERS.map(({ value, label }) => (
        <Link
          key={value}
          href={getFeedHref({ ...router.query, order: value })}
          prefetch={false}
          data-active={currentOrder === value}
        >
          {label}
        </Link>
      ))}
    </StyledWrapper>
  )
}

export default OrderButtons

const StyledWrapper = styled.div`
  display: flex;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  a {
    cursor: pointer;
    color: ${({ theme }) => theme.colors.gray10};

    &[data-active="true"] {
      font-weight: 700;

      color: ${({ theme }) => theme.colors.gray12};
    }
  }
`
