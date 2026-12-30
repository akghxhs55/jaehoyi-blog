import Head from "next/head"
import CustomError from "src/routes/Error"
export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>404 · Page not found</title>
        <meta name="robots" content="noindex,follow" />
      </Head>
      <CustomError />
    </>
  )
}
