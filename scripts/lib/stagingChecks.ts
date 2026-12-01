import { encodeSignatureHeader } from '@sanity/webhook'

/**
 * True when a `Cache-Status` header reports a cache hit. Netlify lists one entry per layer, for example
 * `"Netlify Durable"; hit; ttl=31535900, "Netlify Edge"; fwd=miss; stored`. With
 * `Cache-Control: must-revalidate` the edge layer revalidates against the durable cache on every
 * request, so the edge entry stays `fwd=miss` and the durable entry carries the hit: either one counts.
 * A purged entry shows `fwd=stale`, `uri-miss` or `vary-miss` instead.
 */
export function isCacheHit(cacheStatus: string | null) {
  if (!cacheStatus)
    return false
  return cacheStatus.split(/,\s*(?=")/).some(entry => /^"Netlify (?:Edge|Durable)"/i.test(entry.trim()) && /;\s*hit\b/i.test(entry))
}

/** Signed webhook request for an idempotent, document-scoped purge (`doc:<id>` only). */
export async function buildSignedWebhook(options: { secret: string, id: string, type: string, dataset?: string, now?: number }) {
  const body = JSON.stringify({
    _id: options.id,
    _type: options.type,
    operation: 'update',
    collectionChanged: false,
    ...(options.dataset
      ? { dataset: options.dataset }
      : {}),
  })
  const signature = await encodeSignatureHeader(body, options.now ?? Date.now(), options.secret)
  return {
    body,
    headers: { 'content-type': 'application/json', 'sanity-webhook-signature': signature },
  }
}
