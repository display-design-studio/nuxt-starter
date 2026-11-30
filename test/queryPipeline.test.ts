import { describe, expect, test } from 'bun:test'
import { evaluate, parse } from 'groq-js'
import { getRevalidateCacheTags } from '../server/utils/sanityWebhook'
import { getHomeCacheTags, homeQuery } from '../shared/utils/homeQuery'
import { getPageCacheTags, pageQuery } from '../shared/utils/pageQuery'
import { buildSitemapEntries, sitemapPagesQuery } from '../shared/utils/sitemap'

type Doc = Record<string, unknown> & { _id: string, _type: string }

async function run<T>(query: string, dataset: Doc[], params: Record<string, unknown> = {}) {
  const value = await evaluate(parse(query, { params }), { dataset, params })
  return await value.get() as T
}

const home: Doc = {
  _id: 'home',
  _type: 'home',
  title: { en: 'Home', it: 'Casa' },
}
const about: Doc = {
  _id: 'page-about',
  _type: 'page',
  title: { en: 'About' },
  slug: {
    en: { current: 'about' },
    it: { current: 'chi-siamo' },
  },
}
const contact: Doc = {
  _id: 'page-contact',
  _type: 'page',
  title: { en: 'Contact' },
  slug: {
    en: { current: 'contact' },
  },
}
const draft: Doc = {
  ...about,
  _id: 'drafts.page-about',
  title: { en: 'Draft only' },
}

describe('queries evaluated against fixture data', () => {
  test('home selects the localized title', async () => {
    expect(await run(homeQuery, [home, about], { lang: 'en' })).toEqual({ _id: 'home', _type: 'home', title: 'Home' })
    expect(await run(homeQuery, [home], { lang: 'it' })).toMatchObject({ title: 'Casa' })
    expect(await run(homeQuery, [about], { lang: 'en' })).toBeNull()
  })

  test('page matches the slug of the requested language only', async () => {
    const dataset = [about, contact]
    expect(await run(pageQuery, dataset, { lang: 'en', slug: 'about' })).toMatchObject({ _id: 'page-about' })
    expect(await run(pageQuery, dataset, { lang: 'it', slug: 'chi-siamo' })).toMatchObject({ _id: 'page-about' })
    expect(await run(pageQuery, dataset, { lang: 'en', slug: 'chi-siamo' })).toBeNull()
    expect(await run(pageQuery, dataset, { lang: 'en', slug: 'missing' })).toBeNull()
  })

  test('unpublish and slug change are reflected in page and sitemap results', async () => {
    const renamed = {
      ...about,
      slug: {
        en: { current: 'about-us' },
      },
    }
    expect(await run(pageQuery, [renamed], { lang: 'en', slug: 'about' })).toBeNull()
    expect(await run(pageQuery, [renamed], { lang: 'en', slug: 'about-us' })).toMatchObject({ _id: 'page-about' })
    expect(buildSitemapEntries(await run(sitemapPagesQuery, [renamed, contact]))).toEqual([
      { loc: '/about-us', _sitemap: 'en' },
      { loc: '/contact', _sitemap: 'en' },
    ])
    expect(buildSitemapEntries(await run(sitemapPagesQuery, [contact]))).toEqual([
      { loc: '/contact', _sitemap: 'en' },
    ])
  })
})

describe('query result → declared tags → signed webhook purge', () => {
  test('every response tag is purged by the delivery for its own document', async () => {
    const page = await run<{ _id: string }>(pageQuery, [about, contact], { lang: 'en', slug: 'about' })
    const declared = getPageCacheTags(page)
    expect(declared).toEqual(['doc:page-about'])
    for (const body of [
      {
        _id: 'page-about',
        _type: 'page',
        operation: 'update',
        collectionChanged: false,
      },
      {
        _id: 'page-about',
        _type: 'page',
        operation: 'update',
        collectionChanged: true,
      },
      { _id: 'page-about', _type: 'page', operation: 'delete' },
    ] as const) {
      const purged = getRevalidateCacheTags(body)
      expect(declared.every(tag => purged.includes(tag))).toBe(true)
    }
    // Another page's edit leaves this response alone.
    expect(getRevalidateCacheTags({
      _id: 'page-contact',
      _type: 'page',
      operation: 'update',
      collectionChanged: false,
    })).not.toContain('doc:page-about')
  })

  test('a new home document purges the cached first-home selection', async () => {
    const selected = await run<{ _id: string }>(homeQuery, [home], { lang: 'en' })
    const declared = getHomeCacheTags(selected)
    const purged = getRevalidateCacheTags({ _id: 'home-2', _type: 'home', operation: 'create' })
    expect(declared.some(tag => purged.includes(tag))).toBe(true)
  })

  test('a draft save does not purge published caches', () => {
    // Published-perspective filtering of drafts is Sanity's job (covered by the live smoke script).
    expect(getRevalidateCacheTags({ _id: draft._id, _type: 'page' })).toEqual([])
  })
})
