import styled from "@emotion/styled"
import Link from "next/link"
import { useRouter } from "next/router"
import { getFeedHref } from "src/libs/utils/feedUrl"
import { FeedOrder } from "src/types"

const ORDERS: { value: FeedOrder; label: string }[] = [
  { value: "desc", label: "Newest" },
  { value: "asc", label: "Oldest" },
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
          aria-current={currentOrder === value ? "true" : undefined}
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
    @media (pointer: coarse) {
      display: flex;
      align-items: center;
      min-height: 44px;
    }
    padding: 0.55rem 0.65rem;
    border-radius: 0.65rem;
    cursor: pointer;
    color: ${({ theme }) => theme.colors.subtext1};

    &[data-active="true"] {
      background: ${({ theme }) => theme.colors.base};
      font-weight: 700;

      color: ${({ theme }) => theme.colors.text};
    }
  }
`
