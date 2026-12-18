/**
 * Staging check of the real chain: cache hit -> signed webhook -> purge -> regeneration.
 * It sends ONE signed, document-scoped webhook (operation update, collectionChanged false, which
 * purges only `doc:<id>`) to the staging site. Never point it at production without intent.
 *
 * Usage:
 *   VERIFY_STAGING_URL=https://staging.example.com \
 *   NUXT_SANITY_WEBHOOK_SECRET=... VERIFY_DOC_ID=<published document id> \
 *   [VERIFY_PAGE_PATH=/about] [VERIFY_DOC_TYPE=page] [NUXT_SANITY_DATASET=staging] \
 *   [VERIFY_QUERY_PATH=/about] \
 *   bun scripts/verify-staging.ts
 *
 * Skips (exit 0) when the required variables are missing. Needs the page at VERIFY_PAGE_PATH to
 * depend on the document VERIFY_DOC_ID (its own page, or a document its response is tagged with).
 *
 * VERIFY_QUERY_PATH (optional) names a cached page that must ignore unknown query parameters: a
 * parameter nobody reads must not create a new cache entry, otherwise a scraper appending random query
 * strings turns every request into a server-function invocation. Leave it unset for pages that
 * legitimately vary on the query string.
 */
import process from 'node:process'
import { buildSignedWebhook, isCacheHit } from './lib/stagingChecks'

const base = process.env.VERIFY_STAGING_URL?.replace(/\/$/, '')
const secret = process.env.NUXT_SANITY_WEBHOOK_SECRET
const id = process.env.VERIFY_DOC_ID
if (!base || !secret || !id) {
  console.log('SKIP staging check: set VERIFY_STAGING_URL, NUXT_SANITY_WEBHOOK_SECRET and VERIFY_DOC_ID')
  process.exit(0)
}

const path = process.env.VERIFY_PAGE_PATH || '/'
const type = process.env.VERIFY_DOC_TYPE || 'page'
let failures = 0

function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail
    ? `: ${detail}`
    : ''}`)
  if (!ok)
    failures++
}

async function get() {
  const response = await fetch(`${base}${path}`, {
    headers: { 'cache-control': 'no-cache, max-age=0' },
  })
  await response.arrayBuffer()
  return response
}

// 1. The page is served and, after a warm-up request, comes from the edge cache.
await get()
const warm = await get()
check('page responds 200', warm.status === 200, String(warm.status))
check('page is served from the cache', isCacheHit(warm.headers.get('cache-status')), warm.headers.get('cache-status') ?? 'no Cache-Status header')

// 1b. Optional: an unknown query parameter must not create a new cache entry on a page that ignores it.
const queryPath = process.env.VERIFY_QUERY_PATH
if (queryPath) {
  const fetchQuery = async (suffix = '') => {
    const response = await fetch(`${base}${queryPath}${suffix}`, {
      headers: { 'cache-control': 'no-cache, max-age=0' },
    })
    await response.arrayBuffer()
    return response
  }
  await fetchQuery()
  await fetchQuery()
  const withQuery = await fetchQuery(`?verify=${Date.now()}`)
  check('an unknown query parameter does not bypass the cache', isCacheHit(withQuery.headers.get('cache-status')), `${withQuery.headers.get('cache-status') ?? 'no Cache-Status header'}; netlify-vary: ${withQuery.headers.get('netlify-vary') ?? 'none'}`)
}

// 2. A signed webhook is accepted and purges the document's tag.
const hook = await buildSignedWebhook({
  secret,
  id,
  type,
  dataset: process.env.NUXT_SANITY_DATASET,
})
const purge = await fetch(`${base}/api/cache/revalidate`, { method: 'POST', headers: hook.headers, body: hook.body })
check('signed webhook acknowledged with 202', purge.status === 202, `${purge.status} ${await purge.text()}`)

// 3. An unsigned request is rejected.
const forged = await fetch(`${base}/api/cache/revalidate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: hook.body,
})
check('unsigned webhook rejected with 401', forged.status === 401, String(forged.status))

// 4. After the purge the next request is regenerated (not an edge hit), then cached again.
await new Promise(resolve => setTimeout(resolve, 2000))
const regenerated = await get()
check('first request after the purge is not a cache hit', !isCacheHit(regenerated.headers.get('cache-status')), regenerated.headers.get('cache-status') ?? 'no Cache-Status header')
await get()
const rewarmed = await get()
check('page is cached again after regeneration', isCacheHit(rewarmed.headers.get('cache-status')), rewarmed.headers.get('cache-status') ?? 'no Cache-Status header')

console.log(failures === 0
  ? 'OK'
  : `FAILED: ${failures} check(s)`)
process.exit(failures === 0
  ? 0
  : 1)
