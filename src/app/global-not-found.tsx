/** @jsxImportSource react */
import CustomError from "src/routes/Error"
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <head>
        <title>404 · Page not found</title>
        <style>{`body{background:#e6e9ef;color:#4c4f69}@media(prefers-color-scheme:dark){body{background:#181825;color:#cdd6f4}}`}</style>
      </head>
      <body>
        <main>
          <CustomError />
        </main>
      </body>
    </html>
  )
}
