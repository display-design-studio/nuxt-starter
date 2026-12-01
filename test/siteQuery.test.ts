import { describe, expect, mock, test } from 'bun:test'
import { evaluate, parse } from 'groq-js'
import { getRevalidateCacheTags } from '../server/utils/sanityWebhook'
import { getSiteCacheTags, siteQuery } from '../shared/utils/siteQuery'
import { createTestEvent, withTestGlobals } from './helpers/nitro'

type Doc = Record<string, unknown> & { _id: string, _type: string }

async function run<T>(dataset: Doc[], lang = 'en') {
  const params = { lang }
  const value = await evaluate(parse(siteQuery, { params }), { dataset, params })
  return await value.get() as T
}

const about: Doc = {
  _id: 'page-about',
  _type: 'page',
  slug: {
    en: { current: 'about' },
    it: { current: 'chi-siamo' },
  },
}
const home: Doc = { _id: 'home', _type: 'home' }
const header: Doc = {
  _id: 'header',
  _type: 'header',
  navigation: [
    {
      label: { en: 'About', it: 'Chi siamo' },
      ref: {
        type: 'internal',
        internalRef: { _ref: 'page-about' },
      },
    },
    {
      label: { en: 'Home' },
      ref: {
        type: 'internal',
        internalRef: { _ref: 'home' },
      },
    },
    {
      label: { en: 'Docs' },
      ref: { type: 'external', externalRef: 'https://example.com' },
    },
  ],
}
const footer: Doc = {
  _id: 'footer',
  _type: 'footer',
  companyInfo: { en: 'Acme Ltd', it: 'Acme Srl' },
  navigation: [],
  socials: [
    { label: 'GitHub', url: 'https://github.com/x' },
  ],
}
const dataset = [header, footer, about, home]

describe('site query', () => {
  test('projects localized labels, text, link type and the resolved target', async () => {
    const site = await run<any>(dataset)
    expect(site.header.navigation).toEqual([
      {
        label: 'About',
        type: 'internal',
        internalId: 'page-about',
        href: '/about',
      },
      {
        label: 'Home',
        type: 'internal',
        internalId: 'home',
        href: '/',
      },
      {
        label: 'Docs',
        type: 'external',
        internalId: null,
        href: 'https://example.com',
      },
    ])
    expect(site.footer.companyInfo).toBe('Acme Ltd')
    expect(site.footer.socials).toEqual([
      { label: 'GitHub', url: 'https://github.com/x' },
    ])
  })

  test('internal hrefs carry the slug of the active locale and never a locale prefix', async () => {
    // NuxtLinkLocale adds `/it` itself: a prefix here would be doubled.
    const it = await run<any>(dataset, 'it')
    expect(it.header.navigation[0]).toEqual({
      label: 'Chi siamo',
      type: 'internal',
      internalId: 'page-about',
      href: '/chi-siamo',
    })
    expect(it.header.navigation[1].href).toBe('/')
    expect(it.footer.companyInfo).toBe('Acme Srl')
  })

  test('file and unresolved internal links', async () => {
    const withFile = {
      ...header,
      navigation: [
        {
          label: { en: 'PDF' },
          ref: {
            type: 'file',
            fileRef: {
              asset: { _ref: 'file-1' },
            },
          },
        },
        {
          label: { en: 'Draft only' },
          ref: {
            type: 'internal',
            internalRef: { _ref: 'page-unpublished' },
          },
        },
        {
          label: { en: 'No it slug' },
          ref: {
            type: 'internal',
            internalRef: { _ref: 'page-about' },
          },
        },
      ],
    }
    const files = [
      { _id: 'file-1', _type: 'sanity.fileAsset', url: 'https://cdn.example/f.pdf' },
    ]
    const en = await run<any>([withFile, ...files, about])
    expect(en.header.navigation.map((i: any) => i.href)).toEqual(['https://cdn.example/f.pdf', null, '/about'])
    // The unpublished target stays a dependency so publishing it refreshes the chrome.
    expect(en.header.navigation[1].internalId).toBe('page-unpublished')
    const noSlug = {
      ...about,
      slug: {
        en: { current: 'about' },
      },
    }
    expect((await run<any>([withFile, ...files, noSlug], 'it')).header.navigation[2].href).toBeNull()
  })

  test('a missing header or footer is a valid empty result', async () => {
    expect(await run([about])).toEqual({ header: null, footer: null })
    expect((await run<any>([footer])).header).toBeNull()
  })
})

describe('site cache dependencies', () => {
  test('tags cover singletons, linked pages and both collections', async () => {
    const site = await run<any>(dataset)
    expect(getSiteCacheTags(site).sort()).toEqual([
      'collection:footer',
      'collection:header',
      'doc:footer',
      'doc:header',
      'doc:home',
      'doc:page-about',
    ])
  })

  test('without documents only the collections are declared, so a first publication invalidates', () => {
    const tags = getSiteCacheTags({ header: null, footer: null })
    expect(tags).toEqual(['collection:header', 'collection:footer'])
    expect(getRevalidateCacheTags({ _id: 'header', _type: 'header', operation: 'create' })).toEqual(
      expect.arrayContaining(['collection:header']),
    )
  })

  test('header edit, linked page slug change and footer edit all purge the chrome', async () => {
    const declared = getSiteCacheTags(await run<any>(dataset))
    const purges = (body: Parameters<typeof getRevalidateCacheTags>[0]) =>
      getRevalidateCacheTags(body).some(tag => declared.includes(tag))
    expect(purges({
      _id: 'header',
      _type: 'header',
      operation: 'update',
      collectionChanged: false,
    })).toBe(true)
    expect(purges({
      _id: 'footer',
      _type: 'footer',
      operation: 'update',
      collectionChanged: false,
    })).toBe(true)
    // A slug change is classified as a collection change on the page and purges doc:<pageId>.
    expect(purges({
      _id: 'page-about',
      _type: 'page',
      operation: 'update',
      collectionChanged: true,
    })).toBe(true)
    // A content-only edit of an unrelated page does not.
    expect(purges({
      _id: 'page-other',
      _type: 'page',
      operation: 'update',
      collectionChanged: false,
    })).toBe(false)
  })
})

describe('site endpoint', () => {
  async function call(url: string, fetchImpl: () => Promise<unknown>) {
    const { setNoStore, setPublicCdnCache } = await import('../server/utils/cdnCache')
    const { getSanityLocale } = await import('../server/utils/sanityParams')
    const { createError, defineEventHandler } = await import('h3')
    const fetchLive = mock(fetchImpl)
    const { event, res } = createTestEvent(url)
    const bindings = {
      defineEventHandler,
      createError,
      setNoStore,
      setPublicCdnCache,
      getSanityLocale,
      getSiteCacheTags,
      siteQuery,
      useSanity: () => ({
        client: {
          withConfig: () => ({ fetch: fetchLive }),
        },
      }),
    }
    const invoke = () => withTestGlobals(bindings, async () => {
      const { default: handler } = await import('../server/api/sanity/site.get')
      return handler(event)
    })
    return { invoke, res, fetchLive }
  }

  test('returns the chrome with dependency tags and the long-lived policy', async () => {
    const site = await run<any>(dataset)
    const { invoke, res, fetchLive } = await call('/api/sanity/site?lang=en', async () => site)
    expect(await invoke()).toEqual(site)
    expect(fetchLive).toHaveBeenCalledTimes(1)
    expect(fetchLive).toHaveBeenCalledWith(siteQuery, { lang: 'en' }, { stega: false })
    expect(res.getHeader('Netlify-Cache-Tag')).toBe(getSiteCacheTags(site).join(','))
    expect(res.getHeader('Netlify-CDN-Cache-Control')).toBe('public, durable, max-age=31536000, must-revalidate')
  })

  test('an upstream failure is a 502 and stays no-store', async () => {
    const { invoke, res } = await call('/api/sanity/site?lang=en', async () => {
      throw new Error('boom')
    })
    await expect(invoke()).rejects.toMatchObject({ statusCode: 502 })
    expect(res.getHeader('Netlify-CDN-Cache-Control')).toBe('no-store')
  })

  test('an unsupported locale is rejected before reading Sanity', async () => {
    const { invoke, fetchLive } = await call('/api/sanity/site?lang=xx', async () => null)
    await expect(invoke()).rejects.toMatchObject({ statusCode: 400 })
    expect(fetchLive).not.toHaveBeenCalled()
  })
})
