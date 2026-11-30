import type { SiteQueryResult } from '#sanity-types'
import { createError } from 'h3'

/**
 * Cached endpoint to fetch the site chrome (header and footer singletons).
 * GET /api/sanity/site
 *
 * @remarks
 * Query string parameters:
 * - `lang` (optional, default `"en"`) — locale code passed to `siteQuery` as `$lang`.
 *
 * Cache behaviour: same contract as `home` — dependency-tagged (`doc:` for header, footer and the
 * pages their navigation links to, plus `collection:header`/`collection:footer`), one-year provider
 * retention, invalidated by the Sanity webhook. A missing header or footer is a valid result.
 */
export default defineEventHandler(async (event) => {
  setNoStore(event, { provisional: true })
  const locale = getSanityLocale(event)
  const sanity = useSanity(event).client.withConfig({
    useCdn: false,
    perspective: 'published',
  })
  let result: SiteQueryResult

  try {
    result = await sanity.fetch<SiteQueryResult>(
      siteQuery,
      {
        lang: locale,
        prefix: localePrefix(locale),
      },
      { stega: false },
    )
  }
  catch (error) {
    console.error('Failed to fetch the Sanity site chrome', error)
    throw createError({ statusCode: 502, statusMessage: 'Failed to fetch from Sanity' })
  }

  setPublicCdnCache(event, getSiteCacheTags(result), {
    queryParams: ['lang'],
  })
  return result
})
