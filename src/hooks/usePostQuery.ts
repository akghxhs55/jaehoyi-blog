import { skipToken, useQuery } from "@tanstack/react-query"
import { useRouter } from "next/router"
import { queryKey } from "src/constants/queryKey"
import { firstParam } from "src/libs/utils"
import { PostDetail } from "src/types"

const usePostQuery = () => {
  const router = useRouter()

  // Fall back to asPath on the very first client render, so that the query key
  // matches the one used during SSR dehydration.
  const slug =
    firstParam(router.query.slug) ?? router.asPath.split("?")[0].slice(1)

  const { data } = useQuery<PostDetail>({
    queryKey: queryKey.post(slug),
    queryFn: skipToken, // rely on dehydrated data; do not fetch on the client
  })

  return data
}

export default usePostQuery
