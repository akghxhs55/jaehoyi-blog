import path from "node:path"
import { mock } from "node:test"
import { pathToFileURL } from "node:url"

/**
 * Replaces a package ("notion-client") or a project file ("src/apis/index.ts").
 * Call it before the module under test is loaded with a dynamic import().
 */
export const mockModule = (target: string, exports: Record<string, unknown>) => {
  const specifier = target.startsWith("src/")
    ? pathToFileURL(path.join(process.cwd(), target)).href
    : target
  return mock.module(specifier, { exports } as never)
}
