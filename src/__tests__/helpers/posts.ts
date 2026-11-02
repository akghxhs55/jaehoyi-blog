import { TPost } from "src/types"

let nextId = 1

export const makePost = (overrides: Partial<TPost> = {}): TPost => {
  const id = nextId++

  return {
    id: `post-${id}`,
    slug: `post-${id}`,
    title: `Post ${id}`,
    date: { start_date: "2026-01-01" },
    type: ["Post"],
    status: ["Public"],
    createdTime: "2026-01-01T00:00:00.000Z",
    fullWidth: false,
    ...overrides,
  }
}
