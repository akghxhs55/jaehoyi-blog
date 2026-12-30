/** @jsxImportSource react */
import Link from "next/link"

// Plain HTML keeps search available even when a route cannot hydrate.
export default function CustomError() {
  return (
    <section className="missing-page">
      <style>{`
      .missing-page{margin:10vh auto;max-width:32rem;padding:2rem;text-align:center;font-family:system-ui,sans-serif;color:inherit}
      .missing-page strong{font-size:5rem;letter-spacing:-.07em}
      .missing-page h1{font-size:1.55rem;font-weight:700;line-height:1.3;margin:.5rem 0 2rem}
      .missing-page form{display:flex;align-items:center;gap:.5rem;margin-bottom:2rem;padding:.3rem .3rem .3rem 1rem;background:rgba(128,128,164,.13);border-radius:1rem}
      .missing-page input[type="search"]{min-width:0;min-height:44px;flex:1;background:none;border:0;color:inherit;font:inherit;font-size:16px}
      .missing-page input::placeholder{color:inherit;opacity:.85}
      .missing-page button{border:none;color:inherit;background:rgba(128,128,164,.2);border-radius:.75rem;padding:0 .9rem;min-height:44px;font:inherit;cursor:pointer}
      .missing-page a{color:inherit;text-decoration:underline;text-underline-offset:4px}
    `}</style>
      <strong>404</strong>
      <h1>Page not found</h1>
      <form role="search" action="/" method="get">
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15l6 6" />
        </svg>
        <input
          type="search"
          name="q"
          aria-label="Search posts"
          placeholder="Search Posts..."
        />
        <button type="submit">Search</button>
      </form>
      <Link href="/">Back to home</Link>
    </section>
  )
}
