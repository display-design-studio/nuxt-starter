import type { RedirectQueryResult } from '#sanity-types'
import { createError } from 'h3'

/**
 * Cached endpoint to look up an editor-managed redirect.
 * GET /api/sanity/redirect
 *
 * @remarks
 * Query string parameters:
 * - `path` (required) — absolute path such as `/it/vecchio-slug`, matched against `redirect.from`.
 *
 * Cache behaviour: a match is dependency-tagged (`doc:<id>`, `collection:redirect`) with the same
 * long-lived policy as other content. No match is a 404 and stays no-store.
 */
export default defineEventHandler(async (event) => {
  setNoStore(event, { provisional: true })
  const path = getSanityPath(event)
  const sanity = useSanity(event).client.withConfig({
    useCdn: false,
    perspective: 'published',
  })
  let result: RedirectQueryResult

  try {
    result = await sanity.fetch<RedirectQueryResult>(
      redirectQuery,
      { path },
      { stega: false },
    )
  }
  catch (error) {
    console.error('Failed to fetch a Sanity redirect', error)
    throw createError({ statusCode: 502, statusMessage: 'Failed to fetch from Sanity' })
  }

  if (!result) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  setPublicCdnCache(event, getRedirectCacheTags(result), {
    queryParams: ['path'],
  })
  return result
})
