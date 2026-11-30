# Design

## Decisions

1. **Dedicated `site` endpoint, one query for header + footer.** Alternative: embed chrome in the home/page queries (strict single read per response) — rejected: it duplicates chrome in every page JSON and needs page→layout data plumbing. The "one fetch per content endpoint" rule in ARCHITECTURE still holds; `verify-cache-build.mjs` is updated from one fetch per HTML response to one per endpoint (HTML = page + site).
2. **Dependencies:** header/footer ids, ids of internally referenced pages (their slug is projected into the links, so a slug change must refresh the chrome), and `collection:header` / `collection:footer` always, so first publication or replacement of a singleton invalidates. Webhook logic is unchanged: a slug change on a page is already classified as a collection change and purges `doc:<pageId>`.
3. **Failure:** read error → layout renders no chrome and disables response caching (never cache a page without its chrome). A missing header/footer document is valid (renders nothing, still tagged with the collection).
4. **Links are resolved in GROQ, not in components.** Each navigation item projects a final `href` (internal path with the locale prefix passed as `$prefix`, external URL, or file URL; `null` when unresolved) plus `internalId` for dependency tagging. Alternative: resolve in the layout — rejected, it duplicates routing rules in Vue and cannot be tested against data. The prefix param keeps the query static (typegen-friendly).
5. **Narrow projection:** only fields the UI needs; localized fields projected with `[$lang]`.

## Risks

- [Linked page missing/unpublished] → link omitted (null internal ref), tag still registered so publication refreshes it.
- [Tag count] → navigation is small; `normalizeCacheTags` already disables caching above 500.
