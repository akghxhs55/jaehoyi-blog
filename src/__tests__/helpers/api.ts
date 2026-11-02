import type { NextApiRequest, NextApiResponse } from "next"

type RequestOptions = {
  method?: string
  query?: Record<string, string | string[]>
  body?: unknown
  headers?: Record<string, string>
  cookies?: Record<string, string>
}

export const createRequest = ({
  method = "GET",
  query = {},
  body,
  headers = {},
  cookies = {},
}: RequestOptions = {}) =>
  ({
    method,
    query,
    body,
    headers,
    cookies,
    socket: { remoteAddress: "127.0.0.1" },
  }) as unknown as NextApiRequest

export type TestResponse = NextApiResponse & {
  statusCode: number
  body: any
  headers: Record<string, any>
  redirectedTo?: string
  revalidated: string[]
  maxConcurrentRevalidations: number
}

export const createResponse = (
  revalidate: (path: string) => Promise<void> = async () => undefined
) => {
  let activeRevalidations = 0
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, any>,
    redirectedTo: undefined as string | undefined,
    revalidated: [] as string[],
    maxConcurrentRevalidations: 0,
    status(code: number) {
      res.statusCode = code
      return res
    },
    json(body: unknown) {
      res.body = body
      return res
    },
    send(body: unknown) {
      res.body = body
      return res
    },
    setHeader(name: string, value: unknown) {
      res.headers[name.toLowerCase()] = value
      return res
    },
    getHeader(name: string) {
      return res.headers[name.toLowerCase()]
    },
    redirect(code: number, url: string) {
      res.statusCode = code
      res.redirectedTo = url
      return res
    },
    async revalidate(path: string) {
      activeRevalidations += 1
      res.maxConcurrentRevalidations = Math.max(
        res.maxConcurrentRevalidations,
        activeRevalidations
      )
      await new Promise((resolve) => setTimeout(resolve, 1))
      try {
        await revalidate(path)
        res.revalidated.push(path)
      } finally {
        activeRevalidations -= 1
      }
    },
  }

  return res as unknown as TestResponse
}
