import { CONFIG } from "site.config"

const formatters = new Map<string, Intl.DateTimeFormat>()

export function formatDate(date: string | number, locale: string) {
  const value = new Date(date)
  if (Number.isNaN(value.getTime())) return "Invalid Date"
  let formatter = formatters.get(locale)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
      // A fixed zone keeps the server-rendered date equal to the hydrated one.
      timeZone: CONFIG.timeZone,
    })
    formatters.set(locale, formatter)
  }
  return formatter.format(value)
}

export const firstParam = <T>(value: T | T[] | undefined) =>
  Array.isArray(value) ? value[0] : value
