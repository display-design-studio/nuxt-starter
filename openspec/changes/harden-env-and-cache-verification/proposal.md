# Proposal

## Why

The frontend hardcodes the Sanity dataset (`production`) while Studio reads it from `SANITY_STUDIO_DATASET`, and the cache webhook never checks which dataset sent it. A staging Studio or Nuxt deploy can therefore read, preview or purge the wrong content. Separately, the query → cache → invalidate → purge pipeline is verified only with stubbed Sanity clients: GROQ queries are never evaluated against data, the full signed-webhook-to-purge path has no end-to-end test, and nothing exercises a real Sanity project.

## What Changes

- Make the dataset configurable through `NUXT_SANITY_DATASET`, defaulting to `production` (no behavior change for existing deployments).
- Let the signed webhook payload carry an optional `dataset`; the handler ignores deliveries from a different dataset without purging. Deliveries without `dataset` stay accepted (backward compatible).
- Document the shared environment matrix (project ID, dataset, webhook secret) for Nuxt, Studio and the webhook, and webhook-failure alerting guidance (Sanity delivery logs, Netlify function errors) in the recovery runbook.
- Add automated verification of the whole pipeline: GROQ queries evaluated on in-memory datasets (home, page, sitemap incl. slug change/unpublish), a signed-webhook → tag → purge round trip, and a gated read-only smoke script against the configured real Sanity project.
- Run the new checks in CI where they need no credentials.

## Capabilities

### New Capabilities

- `sanity-environment-config`: Which Sanity project and dataset each surface (frontend, preview, webhook) uses and how mismatches are rejected.
- `pipeline-verification`: Repeatable automated evidence that queries, cache tagging, webhook invalidation and purge behave as specified.

### Modified Capabilities

None (`content-freshness` from `define-content-freshness-policy` has not been synced to `openspec/specs/`).

## Impact

- Code: `nuxt.config.ts`, `server/utils/sanityWebhook.ts`, `server/api/cache/revalidate.post.ts`, `.env.example`, new tests and `scripts/verify-live-sanity.ts`, `.github/workflows/ci.yml`.
- Docs: README (env matrix, webhook projection with `dataset`, alerting), `.context/ARCHITECTURE.md` env table is owner-managed and is NOT edited; the proposed row is listed in the design for the owner.
- Exclusions: no deployed staging run, no real purge, no publish of test documents, no changes to Studio (sanity-starter) code, no sitemap invalidation or multilingual work, no new dependencies.
