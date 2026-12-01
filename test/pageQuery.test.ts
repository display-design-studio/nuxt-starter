import { describe, expect, test } from 'bun:test'
import { evaluate, parse } from 'groq-js'
import { getPageCacheTags, pageQuery } from '../shared/utils/pageQuery'

type Doc = Record<string, unknown> & { _id: string, _type: string }

async function run<T>(query: string, dataset: Doc[], params: Record<string, unknown>) {
  const value = await evaluate(parse(query, { params }), { dataset, params })
  return await value.get() as T
}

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
