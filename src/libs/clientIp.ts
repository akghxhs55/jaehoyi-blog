import type { NextApiRequest } from "next"

// Only trust the forwarded address when the deployment overwrites this header.
export const clientIp = (req: NextApiRequest) => {
  if (process.env.VERCEL === "1") {
    const header = req.headers["x-forwarded-for"]
    const first = (Array.isArray(header) ? header[0] : header)
      ?.split(",")[0]
      .trim()
    if (first) return first
  }
  return req.socket.remoteAddress || "unknown"
}
