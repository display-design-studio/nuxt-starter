# Design

## Decisions

1. **`blockAiBots: 'training'`.** Blocks training crawlers only; AI search/assistant fetchers keep working. Alternative `true` blocks all AI bots (hurts discoverability); `blockNonSeoBots` (scrapers) is documented as an opt-in because it changes SEO tool access.
2. **Explicit page projection** `_id, _type, title[$lang], slug, description[$lang], content[$lang], seo` mirrors the Studio's `PAGE_BY_SLUG_QUERY` fields; `slug` keeps all locales for alternates. Adding a field is a deliberate act and a place to consider dependencies.
3. **Images via Sanity CDN parameters** (`w`, `auto=format`, `q`), no new dependency: a pure helper builds `src`/`srcset`, a small component renders `<img>` with `sizes`, intrinsic dimensions and lazy loading.
4. **Staging script is read-only except the signed webhook** it sends for an existing document with `operation: update, collectionChanged: false` (idempotent purge). It requires explicit env (`VERIFY_STAGING_URL`, webhook secret, document id) and is never run in CI.
5. **Traffic baseline is a documented procedure**, since the data lives in Netlify.
