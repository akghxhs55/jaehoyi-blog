import { CONFIG } from "site.config"

export function formatDate(date: string | number, locale: string) {
  return new Date(date).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    // A fixed zone keeps the server-rendered date equal to the hydrated one.
    timeZone: CONFIG.timeZone,
  })
}

export const firstParam = <T>(value: T | T[] | undefined) =>
  Array.isArray(value) ? value[0] : value
