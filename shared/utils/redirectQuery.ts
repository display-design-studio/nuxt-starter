import { defineQuery } from 'groq'
import { getDocumentCacheTags } from './cacheDependencies'

/**
 * GROQ query to fetch the editor-managed redirect for an absolute path.
 *
 * @remarks
 * Used by `server/api/sanity/redirect.get.ts`. Requires `$path` (for example `/it/vecchio-slug`).
 * A `redirect` document has `from`, `to` (absolute path or http(s) URL) and `permanent`.
 *
 * @returns `RedirectQueryResult` — the redirect or `null` if none matches.
 */
export const redirectQuery = defineQuery(`*[_type == "redirect" && from == $path && to != $path][0]{
  _id,
  to,
  "permanent": coalesce(permanent, true)
}`)

/** A redirect depends on its document and on the redirect collection (creation/removal). */
export function getRedirectCacheTags(redirect: { _id: string }) {
  return getDocumentCacheTags([redirect], ['redirect'])
}
