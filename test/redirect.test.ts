import { describe, expect, mock, test } from 'bun:test'
import { evaluate, parse } from 'groq-js'
import { validateSanityPath } from '../server/utils/sanityParams'
import { getRevalidateCacheTags } from '../server/utils/sanityWebhook'
import { getPageCacheTags, pageQuery } from '../shared/utils/pageQuery'
import { getRedirectCacheTags, redirectQuery } from '../shared/utils/redirectQuery'
import { createTestEvent, withTestGlobals } from './helpers/nitro'

type Doc = Record<string, unknown> & { _id: string, _type: string }

async function run<T>(query: string, dataset: Doc[], params: Record<string, unknown>) {
  const value = await evaluate(parse(query, { params }), { dataset, params })
  return await value.get() as T
}

const redirects: Doc[] = [
  {
    _id: 'r1',
    _type: 'redirect',
    from: '/old-about',
    to: '/about',
    permanent: true,
  },
  {
    _id: 'r2',
    _type: 'redirect',
    from: '/it/vecchio',
    to: '/it/chi-siamo',
    permanent: false,
  },
  {
    _id: 'r3',
    _type: 'redirect',
    from: '/loop',
    to: '/loop',
  },
  {
    _id: 'r4',
    _type: 'redirect',
    from: '/legacy',
    to: 'https://example.com/new',
  },
]

describe('redirect query', () => {
  test('matches the exact source path and keeps the permanent flag', async () => {
    expect(await run(redirectQuery, redirects, { path: '/old-about' })).toEqual({ _id: 'r1', to: '/about', permanent: true })
    expect(await run(redirectQuery, redirects, { path: '/it/vecchio' })).toEqual({ _id: 'r2', to: '/it/chi-siamo', permanent: false })
    expect(await run(redirectQuery, redirects, { path: '/about' })).toBeNull()
  })

  test('defaults to permanent, supports external targets and ignores self-redirects', async () => {
    expect(await run(redirectQuery, redirects, { path: '/legacy' })).toEqual({ _id: 'r4', to: 'https://example.com/new', permanent: true })
    expect(await run(redirectQuery, redirects, { path: '/loop' })).toBeNull()
  })

  test('its tags are purged by the webhook when the redirect changes or is created/removed', () => {
    const declared = getRedirectCacheTags({ _id: 'r1' })
    expect(declared).toEqual(['doc:r1', 'collection:redirect'])
    const purged = (body: Parameters<typeof getRevalidateCacheTags>[0]) => getRevalidateCacheTags(body)
    expect(purged({ _id: 'r1', _type: 'redirect', operation: 'update' })).toEqual(expect.arrayContaining(['doc:r1']))
    expect(purged({ _id: 'r9', _type: 'redirect', operation: 'create' })).toEqual(expect.arrayContaining(['collection:redirect']))
  })
})

describe('redirect path validation', () => {
  test('accepts absolute bounded paths', () => {
    expect(validateSanityPath('/it/chi-siamo')).toBe('/it/chi-siamo')
  })
  test('rejects relative, protocol-relative, control-character and oversized paths', () => {
    for (const value of [
      'foo',
      '//evil.example',
      '/a\nb',
      '/a\u0000b',
      '',
      '/'.padEnd(301, 'a'),
      ['/a', '/b'],
    ])
      expect(() => validateSanityPath(value)).toThrow()
  })
})

describe('redirect endpoint', () => {
  async function call(url: string, fetchImpl: () => Promise<unknown>) {
    const { setNoStore, setPublicCdnCache } = await import('../server/utils/cdnCache')
    const { getSanityPath } = await import('../server/utils/sanityParams')
    const { createError, defineEventHandler } = await import('h3')
    const fetchLive = mock(fetchImpl)
    const { event, res } = createTestEvent(url)
    const bindings = {
      defineEventHandler,
      createError,
      setNoStore,
      setPublicCdnCache,
      getSanityPath,
      getRedirectCacheTags,
      redirectQuery,
      useSanity: () => ({
        client: {
          withConfig: () => ({ fetch: fetchLive }),
        },
      }),
    }
    const invoke = () => withTestGlobals(bindings, async () => {
      const { default: handler } = await import('../server/api/sanity/redirect.get')
      return handler(event)
    })
    return { invoke, res, fetchLive }
  }

  test('a match is tagged and cached with the long-lived policy', async () => {
    const result = { _id: 'r1', to: '/about', permanent: true }
    const { invoke, res, fetchLive } = await call('/api/sanity/redirect?path=%2Fold-about', async () => result)
    expect(await invoke()).toEqual(result)
    expect(fetchLive).toHaveBeenCalledWith(redirectQuery, { path: '/old-about' }, { stega: false })
    expect(res.getHeader('Netlify-Cache-Tag')).toBe('doc:r1,collection:redirect')
    expect(res.getHeader('Netlify-CDN-Cache-Control')).toBe('public, durable, max-age=31536000, must-revalidate')
  })

  test('no match is a no-store 404 and an invalid path never reads Sanity', async () => {
    const miss = await call('/api/sanity/redirect?path=%2Fnone', async () => null)
    await expect(miss.invoke()).rejects.toMatchObject({ statusCode: 404 })
    expect(miss.res.getHeader('Netlify-CDN-Cache-Control')).toBe('no-store')
    const bad = await call('/api/sanity/redirect?path=foo', async () => null)
    await expect(bad.invoke()).rejects.toMatchObject({ statusCode: 400 })
    expect(bad.fetchLive).not.toHaveBeenCalled()
  })
})

describe('page projection', () => {
  const page: Doc = {
    _id: 'p1',
    _type: 'page',
    title: { en: 'About', it: 'Chi siamo' },
    slug: {
      en: { current: 'about' },
      it: { current: 'chi-siamo' },
    },
    description: { en: 'EN description', it: 'Descrizione' },
    content: {
      en: [
        { _type: 'block' },
      ],
      it: [],
    },
    seo: {
      title: { en: 'SEO EN', it: 'SEO IT' },
      description: { en: 'd' },
    },
    internalNotes: 'must not leak',
    _createdAt: '2026-01-01',
  }

  test('returns only the declared, localized fields and keeps every slug for alternates', async () => {
    const result = await run<any>(pageQuery, [page], { lang: 'it', slug: 'chi-siamo' })
    expect(Object.keys(result).sort()).toEqual([
      '_id',
      '_type',
      'content',
      'description',
      'seo',
      'slug',
      'title',
    ])
    expect(result.title).toBe('Chi siamo')
    expect(result.description).toBe('Descrizione')
    expect(result.seo.title).toBe('SEO IT')
    expect(result.slug.en.current).toBe('about')
    expect(result.internalNotes).toBeUndefined()
    expect(getPageCacheTags(result)).toEqual(['doc:p1'])
  })
})
