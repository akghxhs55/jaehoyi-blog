import assert from "node:assert/strict"
import { test } from "node:test"

import ThemeToggle from "../layouts/RootLayout/Header/ThemeToggle"
import usePostQuery from "../hooks/usePostQuery"
import { renderWithApp } from "./helpers/render"

const PostTitle = () => <span>{usePostQuery()?.title}</span>

test("queries that only read the cache log no errors", (t) => {
  const consoleError = t.mock.method(console, "error", () => undefined)

  renderWithApp(
    <>
      <ThemeToggle />
      <PostTitle />
    </>
  )

  assert.equal(consoleError.mock.callCount(), 0)
})
