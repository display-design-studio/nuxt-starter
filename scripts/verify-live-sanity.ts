/**
 * Read-only smoke check of the production queries against the real Sanity project.
 * Anonymous published reads only: no token, no writes, no purge.
 * Usage: NUXT_SANITY_PROJECT_ID=<id> [NUXT_SANITY_DATASET=production] bun scripts/verify-live-sanity.ts
 */
import process from 'node:process'
import { createClient } from '@sanity/client'
import { getDocumentCacheTags, normalizeCacheTags } from '../shared/utils/cacheDependencies'
import { getHomeCacheTags, homeQuery } from '../shared/utils/homeQuery'
import { getPageCacheTags, pageQuery } from '../shared/utils/pageQuery'
import { redirectQuery } from '../shared/utils/redirectQuery'
import { buildSitemapEntries, sitemapPagesQuery } from '../shared/utils/sitemap'
import { getSiteCacheTags, siteQuery } from '../shared/utils/siteQuery'

const projectId = process.env.NUXT_SANITY_PROJECT_ID
if (!projectId || projectId === 'synthetic') {
  console.log('SKIP live Sanity check: NUXT_SANITY_PROJECT_ID is not set')
  process.exit(0)
}

const dataset = process.env.NUXT_SANITY_DATASET || 'production'
const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-03-10',
  useCdn: false,
  perspective: 'published',
})
const options = { stega: false } as const
let failures = 0
let warnings = 0

function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail
    ? `: ${detail}`
    : ''}`)
  if (!ok)
    failures++
}

function warn(name: string, detail: string) {
  console.log(`WARN ${name}: ${detail}`)
  warnings++
}

try {
  const home = await client.fetch<{ _id: string, _type: string } | null>(homeQuery, { lang: 'en' }, options)
  if (!home) {
    warn('home', `no published home document in ${dataset}`)
  }
  else {
    check('home: published document with a valid id', !home._id.startsWith('drafts.') && home._type === 'home', home._id)
    check('home: valid cache tags', normalizeCacheTags(getHomeCacheTags(home)) !== null, getHomeCacheTags(home).join(','))
  }

  const site = await client.fetch<Parameters<typeof getSiteCacheTags>[0]>(siteQuery, { lang: 'en', prefix: '' }, options)
  if (!site.header && !site.footer)
    warn('site', `no published header or footer in ${dataset}`)
  check('site: query succeeds with valid cache tags', normalizeCacheTags(getSiteCacheTags(site)) !== null, getSiteCacheTags(site).join(','))

  const pages = await client.fetch<Array<{ slug?: Record<string, { current?: string } | null> | null }>>(sitemapPagesQuery, {}, options)
  const entries = buildSitemapEntries(pages)
  check('sitemap: query succeeds and entries are well formed', entries.every(entry => entry.loc.startsWith('/')), `${entries.length} entries`)

  const first = entries.find(entry => entry._sitemap === 'en')
  if (!first) {
    warn('page', 'no published page with an en slug to probe')
  }
  else {
    const slug = first.loc.replace(/^\//, '')
    const page = await client.fetch<{ _id: string } | null>(pageQuery, { lang: 'en', slug }, options)
    check(`page: /${slug} resolves to a published document`, Boolean(page) && !page!._id.startsWith('drafts.'), page?._id)
    if (page)
      check('page: valid cache tags', normalizeCacheTags(getPageCacheTags(page)) !== null, getDocumentCacheTags([page]).join(','))
  }

  const missing = await client.fetch(pageQuery, { lang: 'en', slug: '__verify-missing-slug__' }, options)
  check('page: unknown slug returns null (endpoint answers 404)', missing === null)

  const noRedirect = await client.fetch(redirectQuery, { path: '/__verify-no-redirect__' }, options)
  check('redirect: query succeeds and an unknown path has no redirect', noRedirect === null)

  const drafts = await client.fetch<number>('count(*[_id in path("drafts.**")])', {}, options)
  check('published perspective hides drafts', drafts === 0, `${drafts} drafts visible`)
}
catch (error) {
  failures++
  console.log(`FAIL Sanity request: ${error instanceof Error
    ? error.message
    : String(error)}`)
}

console.log(`${failures === 0
  ? 'OK'
  : 'FAILED'}: ${failures} failure(s), ${warnings} warning(s) on ${projectId}/${dataset}`)
process.exit(failures === 0
  ? 0
  : 1)
