> **Superseded in part:** the editor-managed redirects described below were removed again by `fix-webhook-system-docs-remove-redirects`.

# Proposal

## Why

The template's test Studio is bilingual (EN/IT) while Nuxt ships with English only, so translated slugs, language alternates, slug-change redirects and sitemap freshness were never exercised. Starting bilingual makes the template prove them; a real single-language project just trims the locale list.

## What Changes

- Activate `it` in the template (`shared/utils/locales.ts`); document how a single-language project removes it.
- Pages publish per-locale slugs to the i18n layer so the language switcher and the `hreflang`/canonical links point to the translated path (`/about` ⇄ `/it/chi-siamo`).
- Add editor-managed redirects (`redirect` documents: from path, to path, permanent flag) served by a tagged `redirect` endpoint; a page miss that matches a redirect answers with a real 301/302 instead of a 404.
- Tag sitemap routes with `collection:page` so the existing webhook purge (create/delete/slug change) refreshes them, and switch off the sitemap module's own stale-while-revalidate cache so a regeneration after a purge reads live slugs.
- Studio (sanity-starter, separate repo): Presentation Tool resolves every language's slug and the `/it/:slug` route; add the `redirect` document type.

## Capabilities

### New Capabilities

- `multilingual-seo`: per-locale slugs, alternates and sitemap freshness.
- `slug-redirects`: editor-managed redirects with cache dependencies.

### Modified Capabilities

None.

## Impact

- Code: `shared/utils/locales.ts`, `app/pages/[slug].vue`, new redirect query/endpoint, `nuxt.config.ts` sitemap settings, `shared/utils/sitemapCache.ts`, tests, README. Studio: `presentation/resolve.ts`, `schemaTypes`, `structure`, `queries`.
- Exclusions: no automatic redirect generation on slug change (editors create redirect documents), no sitemap hreflang annotations (page `<head>` carries them), no automatic locale detection or cookies.
