import { isValidSignature } from '@sanity/webhook'
import { describe, expect, test } from 'bun:test'
import { buildSignedWebhook, isEdgeCacheHit } from '../scripts/lib/stagingChecks'
import { getRevalidateCacheTags, hasFreshWebhookSignature, parseRevalidateBody } from '../server/utils/sanityWebhook'

describe('staging check helpers', () => {
  test('detects Netlify edge cache hits only', () => {
    expect(isEdgeCacheHit('"Netlify Edge"; hit')).toBe(true)
    expect(isEdgeCacheHit('"Netlify Durable"; hit, "Netlify Edge"; hit')).toBe(true)
    expect(isEdgeCacheHit('"Netlify Edge"; fwd=miss')).toBe(false)
    expect(isEdgeCacheHit('"Netlify Durable"; hit, "Netlify Edge"; fwd=stale')).toBe(false)
    expect(isEdgeCacheHit(null)).toBe(false)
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
