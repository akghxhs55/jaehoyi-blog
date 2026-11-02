import { getBlockValue, getDateValue, getTextContent } from "notion-utils"
import { NotionAPI } from "notion-client"
import type {
  Block,
  BlockMap,
  CollectionPropertySchemaMap,
  Decoration,
  User,
} from "notion-types"
import { customMapImageUrl } from "src/libs/utils/notion/customMapImageUrl"
import { TPost } from "src/types"
import { getNotionFetchOptions, withNotionRetry } from "./notionCache"

type Author = NonNullable<TPost["author"]>[number]

/** Shares user lookups between pages: most posts have the same author. */
export type UserCache = Map<string, Promise<Author>>

type NotionUser = User & { name?: string }
type UsersResponse = {
  recordMapWithRoles?: {
    notion_user?: Record<string, Parameters<typeof getBlockValue<NotionUser>>[0]>
  }
}

const fetchAuthor = async (userId: string): Promise<Author> => {
  const api = new NotionAPI()
  const response = (await withNotionRetry(() =>
    api.getUsers([userId], getNotionFetchOptions())
  )) as UsersResponse
  const user = getBlockValue(response.recordMapWithRoles?.notion_user?.[userId])

  return {
    id: userId,
    name: user?.name || [user?.family_name, user?.given_name].join(""),
    profile_photo: user?.profile_photo ?? null,
  }
}

const getAuthors = (value: Decoration[], users: UserCache) => {
  // A person property looks like [["‣", [["u", "<user id>"]]], ...]
  const userIds = value.flatMap(([, formats]) =>
    (formats ?? []).flatMap(([type, id]) => (type === "u" ? [id] : []))
  )

  return Promise.all(
    userIds.map((userId) => {
      const author = users.get(userId) ?? fetchAuthor(userId)
      users.set(userId, author)
      return author
    })
  )
}

const getFileUrl = (value: Decoration[], block: Block) => {
  try {
    // A file property looks like [["name", [["a", "<url>"]]]]
    const url = value[0][1]?.[0]?.[1] as string
    return customMapImageUrl(url, block)
  } catch {
    return undefined
  }
}

const getSelectValues = (value: Decoration[]) => {
  const text = getTextContent(value)
  return text ? text.split(",") : undefined
}

async function getPageProperties(
  id: string,
  block: BlockMap,
  schema: CollectionPropertySchemaMap,
  users: UserCache = new Map()
) {
  const blockValue = getBlockValue(block?.[id]) as Block
  const properties: Record<string, unknown> = {}

  for (const [key, value] of Object.entries<Decoration[]>(
    blockValue?.properties ?? {}
  )) {
    properties.id = id

    const definition = schema[key]
    if (!definition?.type) continue

    switch (definition.type) {
      case "file": {
        const url = getFileUrl(value, blockValue)
        if (url) properties[definition.name] = url
        break
      }
      case "date": {
        const { type: _type, ...date } = getDateValue(value) ?? {}
        properties[definition.name] = date
        break
      }
      case "select":
      case "multi_select": {
        const selected = getSelectValues(value)
        if (selected) properties[definition.name] = selected
        break
      }
      case "person":
        properties[definition.name] = await getAuthors(value, users)
        break
      default:
        properties[definition.name] = getTextContent(value)
    }
  }

  return properties as unknown as TPost
}

export { getPageProperties as default }
