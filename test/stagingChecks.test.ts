import { isValidSignature } from '@sanity/webhook'
import { describe, expect, test } from 'bun:test'
import { buildSignedWebhook, isCacheHit } from '../scripts/lib/stagingChecks'
import { getRevalidateCacheTags, hasFreshWebhookSignature, parseRevalidateBody } from '../server/utils/sanityWebhook'

describe('staging check helpers', () => {
  test('detects a hit on the durable or the edge layer', () => {
    // Real header from a live site: the edge layer revalidates (miss), the durable layer hits.
    expect(isCacheHit('"Netlify Durable"; hit; ttl=31535900, "Netlify Edge"; fwd=miss; fwd-status=200; stored')).toBe(true)
    expect(isCacheHit('"Netlify Edge"; hit')).toBe(true)
    expect(isCacheHit('"Netlify Durable"; hit, "Netlify Edge"; hit')).toBe(true)
  })

  test('purged, missed and bypassed responses are not hits', () => {
    expect(isCacheHit('"Netlify Durable"; fwd=stale; ttl=31535638; stored, "Netlify Edge"; fwd=miss; fwd-status=200; stored')).toBe(false)
    expect(isCacheHit('"Netlify Durable"; fwd=uri-miss; stored, "Netlify Edge"; fwd=miss; stored')).toBe(false)
    expect(isCacheHit('"Netlify Durable"; fwd=vary-miss; stored')).toBe(false)
    expect(isCacheHit('"Netlify Durable"; fwd=bypass, "Netlify Edge"; fwd=miss; fwd-status=404')).toBe(false)
    expect(isCacheHit(null)).toBe(false)
  })

  test('the signed webhook is accepted by the real handler logic and purges only the document tag', async () => {
    const { body, headers } = await buildSignedWebhook({
      secret: 'secret',
      id: 'page-1',
      type: 'page',
      dataset: 'staging',
    })
    const signature = headers['sanity-webhook-signature']
    expect(hasFreshWebhookSignature(signature)).toBe(true)
    expect(await isValidSignature(body, signature, 'secret')).toBe(true)
    expect(await isValidSignature(body, signature, 'other-secret')).toBe(false)
    expect(getRevalidateCacheTags(parseRevalidateBody(body))).toEqual(['doc:page-1'])
  })
})
