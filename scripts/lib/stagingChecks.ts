import { encodeSignatureHeader } from '@sanity/webhook'

/**
 * True when a `Cache-Status` header reports a hit from the edge cache. Netlify emits entries such as
 * `"Netlify Edge"; hit` or `"Netlify Durable"; fwd=miss`; only the edge entry counts here.
 */
export function isEdgeCacheHit(cacheStatus: string | null) {
  if (!cacheStatus)
    return false
  return cacheStatus.split(/,\s*(?=")/).some(entry => /^"Netlify Edge"/i.test(entry.trim()) && /;\s*hit\b/i.test(entry))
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
