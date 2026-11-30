# Proposal

## Why

Clients edit header and footer in Sanity, but the starter has no way to render them with correct cache invalidation. Without explicit dependencies, publishing the header (or renaming a page it links to) would leave every cached page with a stale header until a deploy.

## What Changes

- Add a published `site` endpoint returning the header and footer singletons (logo, localized navigation, footer text and socials) in a single GROQ query.
- Render them in the default layout; in preview sessions read drafts directly like other content.
- Tag every HTML/JSON response that renders them with `doc:<headerId>`, `doc:<footerId>`, the `doc:<id>` of every page/home referenced by their navigation, and `collection:header` / `collection:footer` (singleton selection by `[0]`, also covers first publication).
- Degrade safely: if the site read fails, pages render without chrome and are not cached.
- Add tests (query semantics, tags, webhook coverage incl. slug change of a linked page, endpoint contract) and update the compiled-handler verification for the extra per-endpoint read.

## Capabilities

### New Capabilities

- `site-chrome-content`: published header/footer content, its cache dependencies and failure behavior.

### Modified Capabilities

None.

## Impact

- Code: `shared/utils/siteQuery.ts`, `server/api/sanity/site.get.ts`, `app/composables/useSanitySite.ts`, `app/layouts/default.vue`, fallback types, `scripts/verify-cache-build.mjs`, tests, README.
- Behavior: a cache-miss HTML response performs two Sanity reads (page + site), each cached independently; client navigation reuses the layout's data.
- Exclusions: no image optimization, no Studio changes, no mega-menu/nested navigation, no `.context/` edits.
