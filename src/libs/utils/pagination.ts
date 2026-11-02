import { CONFIG } from "site.config"
import { firstParam } from "."

export const getTotalPages = (itemCount: number) =>
  Math.max(1, Math.ceil(itemCount / CONFIG.postsPerPage))

/** Returns the page number of a route or query value, or null if it is not one. */
export const parsePage = (value: string | string[] | undefined) => {
  const page = firstParam(value)
  return page && /^[1-9]\d*$/.test(page) ? Number(page) : null
}

/** Cuts one page out of `items`. Pages past the end show the last page. */
export const paginate = <T>(items: T[], requestedPage: number) => {
  const totalPages = getTotalPages(items.length)
  const currentPage = Math.min(requestedPage, totalPages)
  const start = (currentPage - 1) * CONFIG.postsPerPage

  return {
    items: items.slice(start, start + CONFIG.postsPerPage),
    currentPage,
    totalPages,
  }
}
