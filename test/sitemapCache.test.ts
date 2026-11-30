import { describe, expect, test } from 'bun:test'
import { getSitemapCacheRouteRules } from '../shared/utils/sitemapCache'

// Sitemap routes keep a finite ISR window and carry the page-collection tag the webhook purges.
const sitemapRule = {
  isr: 86400,
  headers: { 'Netlify-Cache-Tag': 'collection:page' },
}

function virtualConfig(config: object) {
  return `export default ${JSON.stringify(config)}`
}

describe('sitemap retention exceptions from resolved module metadata', () => {
  test('resolves the current single locale names and keeps content routes out', () => {
    const rules = getSitemapCacheRouteRules(virtualConfig({
      sitemapName: 'sitemap.xml',
      isMultiSitemap: true,
      sitemapsPathPrefix: '/__sitemap__',
      sitemaps: {
        index: { _route: '/sitemap_index.xml' },
        en: { _route: '/__sitemap__/en.xml' },
      },
    }))
    expect(rules).toEqual({
      '/sitemap.xml': sitemapRule,
      '/sitemap_index.xml': sitemapRule,
      '/__sitemap__/**': sitemapRule,
      '/__sitemap__/en.xml': sitemapRule,
    })
    expect(rules['/**']).toBeUndefined()
    expect(rules['/api/__sitemap__/urls']).toBeUndefined()
  })

  test('covers synthetic multiple locales, custom prefix and root named maps', () => {
    for (const prefix of ['/maps', false] as const) {
      const path = prefix || ''
      const rules = getSitemapCacheRouteRules(virtualConfig({
        sitemapName: 'sitemap.xml',
        isMultiSitemap: true,
        sitemapsPathPrefix: prefix,
        sitemaps: {
          en: { _route: `${path}/en.xml` },
          it: { _route: `${path}/it.xml` },
        },
      }))
      expect(rules[`${path}/en.xml`]).toEqual(sitemapRule)
      expect(rules[`${path}/it.xml`]).toEqual(sitemapRule)
      expect(rules['/sitemap_index.xml']).toEqual(sitemapRule)
      expect(rules['/**']).toBeUndefined()
    }
  })

  test('covers a custom single sitemap and fails visibly on incompatible module metadata', () => {
    expect(getSitemapCacheRouteRules(virtualConfig({
      sitemapName: 'custom-map.xml',
      isMultiSitemap: false,
      sitemaps: {
        main: { route: '/custom-map.xml' },
      },
    }))).toEqual({
      '/custom-map.xml': sitemapRule,
    })
    expect(() => getSitemapCacheRouteRules('not a static export')).toThrow()
  })
})
