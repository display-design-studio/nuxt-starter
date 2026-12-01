import { existsSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { resolveCacheProvider } from './shared/cache/selection'
import { DEFAULT_LOCALE, LOCALES } from './shared/utils/locales'
import { getSitemapCacheRouteRules } from './shared/utils/sitemapCache'

const generatedSanityTypesUrl = new URL(
  './studio/types/sanity.types.ts',
  import.meta.url,
)
const fallbackSanityTypesUrl = new URL(
  './shared/types/sanity.types.ts',
  import.meta.url,
)

// Frontend, preview and webhook must agree on the dataset; Studio uses SANITY_STUDIO_DATASET.
const sanityDataset = process.env.NUXT_SANITY_DATASET || 'production'

const cacheProvider = resolveCacheProvider(process.env)
const cacheProviderDefine = {
  __CACHE_PROVIDER__: JSON.stringify(cacheProvider.id),
}

// Dev-only tooling lives in devDependencies and is not loaded by production builds.
const devModules = process.env.NODE_ENV === 'production'
  ? []
  : ['@nuxt/a11y', '@nuxt/eslint', '@nuxt/hints']

export default defineNuxtConfig({
  modules: [
    ...devModules,
    '@nuxt/scripts',
    '@nuxtjs/sanity',
    '@nuxtjs/i18n',
    '@nuxtjs/seo',
  ],

  devtools: { enabled: true },

  hooks: {
    // nitro:init runs after the sitemap module has resolved locale names and its virtual config.
    'nitro:init': (nitro) => {
      const errorHandlers = nitro.options.errorHandler
      nitro.options.errorHandler = [
        fileURLToPath(new URL('./server/error-handler.ts', import.meta.url)),
        ...(Array.isArray(errorHandlers)
          ? errorHandlers
          : [errorHandlers]),
      ]
      const sitemapConfig = nitro.options.virtual['#sitemap-virtual/static-config.mjs']
      if (typeof sitemapConfig !== 'string')
        throw new TypeError('Cannot resolve sitemap cache policy from the installed module')
      for (const [route, rule] of Object.entries(getSitemapCacheRouteRules(sitemapConfig))) {
        nitro.options.routeRules[route] = {
          ...nitro.options.routeRules[route],
          ...rule,
        }
      }
    },
    // Visual editing overlay (React + @sanity/ui, ~780 kB) is only needed in
    // preview sessions: stop Nuxt from prefetching it for every visitor.
    'build:manifest': (manifest) => {
      for (const entry of Object.values(manifest)) {
        if (entry.isDynamicEntry && /visual-editing/.test(entry.src ?? ''))
          entry.prefetch = entry.preload = false
      }
    },
  },

  css: ['~/assets/css/main.css'],

  // Site URL: set `NUXT_PUBLIC_SITE_URL` (Netlify's `URL` is detected automatically).
  // Site name and description come from `nuxtSiteConfig` in `i18n/locales/*.json`.

  runtimeConfig: {
    sanityWebhookSecret: '',
    // Server-only: webhook deliveries naming another dataset are ignored.
    sanityDataset,
  },

  alias: {
    '#sanity-types': fileURLToPath(
      existsSync(generatedSanityTypesUrl)
        ? generatedSanityTypesUrl
        : fallbackSanityTypesUrl,
    ),
  },

  routeRules: {
    '/**': {
      isr: true,
      headers: {
        'cache-control': 'public, max-age=0, must-revalidate',
      },
    },
    '/api/**': { isr: false },
    '/api/cache/**': {
      isr: false,
      robots: false,
      headers: {
        'cache-control': 'no-store',
      },
    },
    '/preview/**': {
      isr: false,
      robots: false,
      headers: {
        'cache-control': 'no-store',
      },
    },
    '/_sanity/**': {
      isr: false,
      robots: false,
      headers: {
        'cache-control': 'no-store',
      },
    },
  },
  compatibilityDate: '2025-07-15',

  typescript: {
    tsConfig: {
      compilerOptions: {
        paths: {
          // `studio/` installs its own @sanity/client. Its generated types augment that package, so point every
          // import at the app's copy: otherwise the augmentation targets a module the program never loads.
          '@sanity/client': ['../node_modules/@sanity/client'],
        },
      },
    },
  },

  vite: {
    define: cacheProviderDefine,
    plugins: [
      tailwindcss(),
    ],
  },

  nitro: {
    typescript: {
      tsConfig: {
        compilerOptions: {
          paths: {
            '@sanity/client': ['../node_modules/@sanity/client'],
          },
        },
      },
    },
    // Only an explicit NUXT_CACHE_PROVIDER sets the preset; otherwise Nitro detects it as before.
    ...(cacheProvider.preset
      ? { preset: cacheProvider.preset }
      : {}),
    replace: cacheProviderDefine,
  },

  i18n: {
    strategy: 'prefix_except_default',
    defaultLocale: DEFAULT_LOCALE,
    // Absolute URLs for hreflang/canonical alternates (Netlify's `URL` is detected automatically).
    baseUrl: process.env.NUXT_PUBLIC_SITE_URL || process.env.URL || 'http://localhost:3000',
    locales: LOCALES.map(({ code, name, language }) => ({
      code,
      name,
      language,
      file: `${code}.json`,
    })),
  },

  ogImage: {
    enabled: false,
  },

  // Block AI *training* crawlers; AI search/assistant fetchers and normal search bots stay allowed.
  // Add `blockNonSeoBots: true` to also refuse generic scrapers (see README, Crawlers).
  robots: {
    blockAiBots: 'training',
  },

  schemaOrg: {
    enabled: false,
  },

  sanity: {
    projectId: process.env.NUXT_SANITY_PROJECT_ID,
    dataset: sanityDataset,
    apiVersion: '2026-03-10',
    perspective: 'published',
    useCdn: true,
    visualEditing: {
      token: process.env.NUXT_SANITY_TOKEN,
      studioUrl: process.env.NUXT_SANITY_VISUAL_EDITING_STUDIO_URL,
      stega: true,
    },
  },

  sitemap: {
    sources: ['/api/__sitemap__/urls'],
    // Browser/crawler Cache-Control for the sitemap. The long-lived cache is the ISR entry of the route,
    // tagged `collection:page` (see `getSitemapCacheRouteRules`) so the page webhook purge refreshes it.
    cacheMaxAgeSeconds: 600,
    // The module's own stale-while-revalidate cache would hand the *previous* list to the regeneration that
    // follows a purge, and ISR would then keep it for a day. A `null` storage driver keeps nothing, so every
    // regeneration reads the live published slugs.
    runtimeCacheStorage: { driver: 'null' },
  },
})
