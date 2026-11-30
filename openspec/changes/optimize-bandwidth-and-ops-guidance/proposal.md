# Proposal

## Why

Cache hits avoid GROQ reads but HTML, JSON, images and crawler traffic still cost bandwidth, the page query projects whole documents, `robots.txt` allows every bot, and the review's operational guidance (alerts, staging check, reserved content, query checklist) is only partly written.

## What Changes

- Block AI *training* crawlers by default (search/user-triggered AI bots stay allowed) and document the optional scraper block.
- Replace the page query's `...` with an explicit projection of the fields the Studio page schema defines.
- Add a responsive image helper and component for Sanity CDN images (width ladder, `auto=format`) and use it for header/footer logos.
- Add a gated staging verification script (signed webhook → purge → regeneration) and a traffic-baseline procedure (hit/miss, user agents, bandwidth).
- Document reserved-content guidance (public datasets are queryable) and a checklist for adding queries (tags, projection, webhook classification).

## Capabilities

### New Capabilities

- `bandwidth-and-crawlers`: crawler policy, narrow projections, responsive images.

### Modified Capabilities

None.

## Impact

- Code: `nuxt.config.ts`, `shared/utils/pageQuery.ts`, fallback types, new image helper/component, layout, `scripts/verify-staging.ts`, README, tests.
- Exclusions: no real traffic data is analysed (needs the deployed site), no paywall/auth implementation, no change to cache retention.
