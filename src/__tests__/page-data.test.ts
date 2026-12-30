import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { CONFIG } from "site.config"
import { mockModule } from "./helpers/mockModule"
import { makeRecordMap, text } from "./helpers/notionRecordMap"
import { makePost } from "./helpers/posts"

const revalidate = CONFIG.revalidateTime
const state = {
  posts: [] as ReturnType<typeof makePost>[],
  recordMapRequests: [] as string[],
}

mockModule("src/apis/index.ts", {
  getPosts: async () => state.posts,
  getRecordMap: async (id: string) => {
    state.recordMapRequests.push(id)
    return makeRecordMap([
      { id, type: "page", content: ["body"], crdt_data: {} },
      text("body", "Body text"),
      text("orphan", "Unused block"),
    ])
  },
})

const pages = {
  home: () => import("../pages/index"),
  list: () => import("../pages/page/[page]"),
  tag: () => import("../pages/tag/[tag]"),
  tagList: () => import("../pages/tag/[tag]/page/[page]"),
  category: () => import("../pages/category/[category]"),
  categoryList: () => import("../pages/category/[category]/page/[page]"),
  detail: () => import("../pages/[slug]"),
}

const staticProps = async (page: { getStaticProps: unknown }, params = {}) =>
  (await (page.getStaticProps as Function)({ params })) as any
const staticPaths = async (page: { getStaticPaths: unknown }) =>
  (await (page.getStaticPaths as Function)({})) as any

const notFound = { notFound: true, revalidate }

beforeEach(() => {
  state.recordMapRequests = []
  state.posts = [
    makePost({
      id: "dev",
      slug: "dev",
      tags: ["🏗️ Dev", "Shared"],
      category: ["Tech"],
    }),
    makePost({
      id: "game",
      slug: "game",
      tags: ["🎮 Game", "Shared"],
      category: ["일상"],
    }),
    makePost({
      id: "hidden",
      slug: "hidden",
      status: ["PublicOnDetail"],
      tags: ["Hidden"],
      category: ["Secret"],
    }),
    makePost({ id: "about", slug: "about", type: ["Page"] }),
    makePost({ id: "draft", slug: "draft", status: ["Private"] }),
  ]
})

const postSlugs = (props: { posts: { slug: string }[] }) =>
  props.posts.map((post) => post.slug)

describe("home and list pages", () => {
  test("home lists public posts and their tags", async () => {
    const { props, revalidate: time } = await staticProps(await pages.home())

    assert.deepEqual(postSlugs(props), ["dev", "game"])
    assert.deepEqual(props.allTags, ["🏗️ Dev", "Shared", "🎮 Game"])
    assert.equal(time, revalidate)
  })

  test("list pages send only the current slice", async () => {
    state.posts = Array.from({ length: CONFIG.postsPerPage + 1 }, (_, i) =>
      makePost({ slug: String(i) })
    )
    const { props } = await staticProps(await pages.list(), { page: "2" })
    assert.deepEqual(postSlugs(props), [String(CONFIG.postsPerPage)])
    assert.equal(props.posts[0].status, undefined)
    assert.equal(props.currentPage, 2)
  })

  test("only pre-generate existing pages", async () => {
    const { paths, fallback } = await staticPaths(await pages.list())

    assert.deepEqual(
      paths.map((path: { params: { page: string } }) => path.params.page),
      ["1"]
    )
    assert.equal(fallback, "blocking")
  })

  for (const page of ["abc", "0", "-1", "1.5", "1e1"]) {
    test(`list page "${page}" does not exist`, async () => {
      assert.deepEqual(
        await staticProps(await pages.list(), { page }),
        notFound
      )
    })
  }
})

describe("tag pages", () => {
  test("list public posts with the tag", async () => {
    const { props } = await staticProps(await pages.tag(), { tag: "🏗️ Dev" })

    assert.deepEqual(postSlugs(props), ["dev"])
    assert.equal(props.tag, "🏗️ Dev")
    assert.equal(props.currentPage, 1)
    assert.equal(props.categories.Tech, 1)
    assert.equal(props.categories["일상"], 1)
  })

  test("do not exist for unknown or hidden tags", async () => {
    for (const tag of ["Unknown", "Hidden"]) {
      assert.deepEqual(await staticProps(await pages.tag(), { tag }), notFound)
    }
  })

  test("pre-generate tags by usage", async () => {
    const { paths, fallback } = await staticPaths(await pages.tag())

    assert.deepEqual(paths[0], { params: { tag: "Shared" } })
    assert.equal(paths.length, 3)
    assert.equal(fallback, "blocking")
  })

  test("rejects pages beyond the available posts", async () => {
    assert.deepEqual(
      await staticProps(await pages.tagList(), { tag: "Shared", page: "2" }),
      notFound
    )
  })

  test("paged routes reject bad pages and unknown tags", async () => {
    const page = await pages.tagList()

    assert.deepEqual(
      await staticProps(page, { tag: "Shared", page: "0" }),
      notFound
    )
    assert.deepEqual(
      await staticProps(page, { tag: "Unknown", page: "1" }),
      notFound
    )
  })

  test("paged routes pre-generate the first page of each tag", async () => {
    const { paths } = await staticPaths(await pages.tagList())

    assert.deepEqual(paths[0], { params: { tag: "Shared", page: "1" } })
  })
})

describe("category pages", () => {
  test("list public posts in the category", async () => {
    const { props } = await staticProps(await pages.category(), {
      category: "일상",
    })

    assert.deepEqual(postSlugs(props), ["game"])
    assert.equal(props.category, "일상")
  })

  test("do not exist for unknown or hidden categories", async () => {
    for (const category of ["Unknown", "Secret"]) {
      assert.deepEqual(
        await staticProps(await pages.category(), { category }),
        notFound
      )
    }
  })

  test("pre-generate each public category", async () => {
    const { paths } = await staticPaths(await pages.category())

    assert.deepEqual(
      paths
        .map((path: { params: { category: string } }) => path.params.category)
        .sort(),
      ["Tech", "일상"].sort()
    )
  })

  test("rejects pages beyond the available posts", async () => {
    assert.deepEqual(
      await staticProps(await pages.categoryList(), {
        category: "Tech",
        page: "3",
      }),
      notFound
    )
  })

  test("paged routes reject bad pages and unknown categories", async () => {
    const page = await pages.categoryList()

    assert.deepEqual(
      await staticProps(page, { category: "Tech", page: "x" }),
      notFound
    )
    assert.deepEqual(
      await staticProps(page, { category: "Unknown", page: "1" }),
      notFound
    )
  })
})

describe("detail pages", () => {
  const detailData = async (slug: string) => {
    const { props } = await staticProps(await pages.detail(), { slug })
    return props.dehydratedState.queries[0].state.data
  }

  test("pre-generate every public document", async () => {
    const { paths, fallback } = await staticPaths(await pages.detail())

    assert.deepEqual(paths, ["/dev", "/game", "/hidden", "/about"])
    assert.equal(fallback, "blocking")
  })

  test("do not exist for private, unknown or missing slugs", async () => {
    for (const slug of ["draft", "unknown", undefined]) {
      assert.deepEqual(
        await staticProps(await pages.detail(), { slug }),
        notFound
      )
    }
    assert.deepEqual(state.recordMapRequests, [])
  })

  test("are reachable for documents hidden from the feed", async () => {
    assert.equal((await detailData("hidden")).id, "hidden")
    assert.equal((await detailData("about")).id, "about")
  })

  test("recommend public matching posts without extra Notion reads", async () => {
    state.posts.push(
      makePost({ slug: "secret", tags: ["Shared"], status: ["PublicOnDetail"] })
    )
    assert.deepEqual((await detailData("dev")).related, [
      { slug: "game", title: state.posts[1].title },
    ])
    assert.deepEqual(state.recordMapRequests, ["dev"])
  })

  test("dehydrate the pruned record map", async () => {
    const data = await detailData("dev")

    assert.deepEqual(state.recordMapRequests, ["dev"])
    assert.deepEqual(Object.keys(data.recordMap.block).sort(), ["body", "dev"])
    assert.equal(data.recordMap.block.dev.value.crdt_data, undefined)
  })

  test("use the document text as an excerpt without a summary", async () => {
    assert.equal((await detailData("dev")).excerpt, "Body text")
  })

  test("prefer the written summary", async () => {
    state.posts[0].summary = "Written summary"

    assert.equal((await detailData("dev")).excerpt, "Written summary")
  })

  test("store the post under its slug", async () => {
    const { props } = await staticProps(await pages.detail(), { slug: "dev" })

    assert.deepEqual(props.dehydratedState.queries[0].queryKey, ["post", "dev"])
  })

  test("produce JSON-serializable props for Next.js", async () => {
    const result = await staticProps(await pages.detail(), { slug: "dev" })

    assert.deepEqual(JSON.parse(JSON.stringify(result.props)), result.props)
  })
})
