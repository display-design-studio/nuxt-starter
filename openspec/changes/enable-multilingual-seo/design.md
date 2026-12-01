# Design

## Decisions

1. **Template is bilingual, projects trim.** `LOCALES` lists `en` and `it`. A single-language project removes entries from `LOCALES` and the unused `i18n/locales/*.json`; nothing else is locale-specific.
2. **Translated slugs through the i18n params API.** The page registers `{ locale: { slug } }` for every locale that has a slug; the module then generates switcher paths and alternates. Alternative: hand-written `<link rel="alternate">` — rejected, it duplicates what the module already does for canonical/hreflang.
3. **Redirects are data, not code.** A `redirect` document (`from`, `to`, `permanent`) is the only source. Alternative: auto-track slug history in Studio — rejected for the template (needs document actions/hooks and is hard to reason about for multi-language slugs). The endpoint is separate from `page` so the page contract is unchanged and 404 lookups cost one extra read only on a miss.
4. **Redirect responses are dependency-tagged** with `doc:<redirectId>` and `collection:redirect`; the webhook needs no change. Whether the CDN retains a 3xx under ISR must be verified on a deploy; correctness does not depend on it.
5. **Sitemap freshness through tags.** Sitemap routes carry `netlify-cache-tag: collection:page`. The webhook already purges that tag for creates, deletes and slug changes (the page projection marks only slug changes as collection changes). The module's own stale-while-revalidate cache is switched off with a `null` storage driver: found on a live deploy, left on it hands the previous list to the regeneration that follows a purge and ISR then keeps it for a day. The ISR entry is the only cache.
6. **Presentation Tool** resolves `slug.<lang>.current` for every language and both `/:slug` and `/it/:slug` routes (Studio repo).

## Risks / Trade-offs

- [Redirect chains/loops] → a redirect whose target also matches a redirect is followed once by the browser; the endpoint rejects `from === to`.
- [Sitemap lag up to 10 min on a warm instance] → documented; far below the previous 24 h.
- [Studio and Nuxt must be released together] → redirect document type is additive; Nuxt tolerates its absence (the query returns no match).
