# Proposal

## Why

A live deploy showed three things: uploading an image makes Sanity deliver a `sanity.imageAsset` document and the webhook answered 400 (a failed delivery in Sanity's log, a false alarm for any alert); editor-managed redirects were judged out of scope for the starter and a redirect target that is a fixed path breaks after a second slug change; and header/footer links were plain `<a>` with the locale prefix baked into the query instead of using the i18n link component.

## What Changes

- The signed webhook accepts Sanity system documents (`sanity.*`), acknowledges them with 200 and does not purge: they never feed a rendered page. The README recommends a filter that excludes them at the source.
- **BREAKING (template only, introduced earlier in this unmerged-to-specs line of work):** remove the editor-managed redirect feature: the `redirect` endpoint, query, cache tags, page lookup and path validation. A renamed slug answers 404. The Studio `redirect` type is removed in the sanity-starter repo.
- Header/footer navigation items carry `type` and a locale-free `href`; internal links render through `NuxtLinkLocale`, external and file links through `NuxtLink`. The `$prefix` query parameter and `localePrefix()` are removed.

## Capabilities

### New Capabilities

- `webhook-system-documents`: how the webhook treats Sanity system documents.
- `site-chrome-links`: how navigation links are resolved and rendered.

### Modified Capabilities

None (the `site-chrome-content` and `slug-redirects` deltas of earlier changes were never synced to `openspec/specs/`; the redirect delta is deleted from `enable-multilingual-seo`).

## Impact

- Code: `server/utils/sanityWebhook.ts`, `server/api/cache/revalidate.post.ts`, `shared/utils/siteQuery.ts`, `app/components/SiteLink.vue`, `app/layouts/default.vue`, page, params and type files, tests, `scripts/verify-*`, README.
- Exclusions: no automatic redirect generation, no replacement for redirects (a project can add its own), no change to cache tags of header/footer.
