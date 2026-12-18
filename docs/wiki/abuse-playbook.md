# Abuse and scraper playbook

How to find abusive automated traffic on a derived project, decide what to block, and prove the block works. Netlify-specific. Facts come from the Netlify docs for [rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/) and [firewall traffic rules](https://docs.netlify.com/manage/security/secure-access-to-sites/traffic-rules/), plus what was observed on a production site (marked *observed*).

**Keep project data out of this repository.** It is public. IP lists, blocked ranges, log screenshots and client names belong in the derived project's private documentation, never here.

## What each control can do

| Control | Strength | Limit |
|---|---|---|
| `robots.txt` | Stops well-behaved crawlers | Advisory only |
| Scanner-probe redirects (`netlify.toml`, active) | `/wp-login.php`, `/.env` and similar answer 410 from the redirect layer, without invoking the server function | Only the listed paths; a scanner that varies paths still reaches the app |
| Rate limit (`netlify.toml`) | Stops bursts from one IP | Path-based only. A site-wide `/*` rule also counts assets and images, so its limit must stay far above a page load: it cannot catch a scraper at tens of requests per minute. Two rules on Free/Personal, five on Pro |
| Firewall Traffic Rules (Netlify UI) | Blocks IPs and CIDR ranges (and countries) before rate limiting, WAF and functions | UI only, no ASN, user-agent or path conditions. Rules per ruleset: 2 on Free/Starter/Personal, 10 on Pro, 500 on Enterprise with High-Performance Edge. IPs per rule: 3 / 50 / 500. No team-wide policy below Enterprise |

Request chain (Netlify): firewall traffic rules, WAF, rate limiting, then edge/durable cache, serverless functions, redirects and static files. Rate limiting only counts requests the firewall let through.

## 1. Find it

In Netlify, *Logs & Metrics* → traffic view:

1. Set the window (24 h or 7 days) and group by **Client address**.
2. Sort by **Functions**, not by Count: a function invocation is the cost, a cache hit is not.
3. Filter by one *Client IP* and read the URL list. Typical abusive patterns:
   - a constant rate around the clock (for example one request every second or two);
   - sequential identifiers (`…/2322157`, `…/2322158`) repeated across every locale prefix;
   - almost all requests ending in errors with the function handling them (probing nonexistent URLs);
   - probe paths such as `/wp-login.php`, `/.env`.

## 2. Identify the owner

```bash
bun scripts/ip-whois.ts 203.0.113.7 198.51.100.20
```

It prints the registered owner, the network range, the CIDR blocks, and whether the address is a **verified** search crawler (reverse DNS that resolves back to the same address). Decide:

| Owner | Action |
|---|---|
| Verified search crawler (Googlebot, Bingbot and similar) | Never block. Fix the URLs they hit instead (a high 404 rate from a crawler means stale links or sitemap entries) |
| Datacenter or hosting provider, range matches the observed traffic | Block the narrowest range that covers it: a `/32`, a `/24`, or the registry block when it is small |
| Consumer or business ISP | At most the single address (`/32`). Ranges contain real customers |
| A very large cloud range (a `/16` or wider) | Do not block it whole: it also hosts legitimate services. Block the `/24` around the observed address |

## 3. Block

Netlify UI → project → *Security* → *Firewall traffic rules*:

1. Keep the baseline *Allow all traffic*.
2. Add **one** rule that blocks the ranges, described with the reason and date (for example `scraper datacenter ranges 2026-12-18`). A rule holds up to 50 addresses on Pro, so one rule is usually enough and is removed in one step.
3. Edit the ruleset for **published deploys**; unpublished (preview) deploys have their own ruleset.

## 4. Verify

- Rules apply as soon as they are saved. *Observed:* for a short time some requests from a blocked IP still ran the server function while others were refused, so allow some minutes before judging.
- Refused requests are logged as `404` answered in about a millisecond or less (Netlify's own 404 page). A function-rendered 404 takes hundreds of milliseconds.
- Compare the Functions column for that IP before and after. A bot keeps retrying after a block; that costs a request, not a function invocation.

## 5. Observability routine

Record the baseline numbers once (README, *Crawlers, bandwidth and images*), then check weekly:

- Top client addresses sorted by Functions (new datacenter addresses with a constant rate and few bytes).
- Share of `404` responses and which URLs.
- Cache hit/miss through the `Cache-Status` header, and function invocations in Netlify's usage page.
- Sanity API usage.

Block and rate-limit rules do not replace looking at the logs: the traffic changes address.

## Behaviour worth knowing

- **404 caching.** Nitro always answers a 404 page with `cache-control: no-cache`, so a nitro plugin cannot set `s-maxage` on it. *Observed:* Netlify still stores such a 404 in its durable cache, so repeating the same missing URL is cheap, but a scanner that varies the URL every time reaches the server function every time.
- **Query strings and cache keys.** Netlify keys server-function responses on the full query string unless the response sends `Netlify-Vary: query=<names>`. *Observed on a production site:* the response header read back as a bare `query` instead of the restricted list the application sent, and an extra query parameter created a new cache entry; the cause was not established. Check it on every project with `VERIFY_QUERY_PATH` in `scripts/verify-staging.ts` (README, *Staging verification*).
- **Wildcards.** In `netlify.toml` a `from` accepts a wildcard only at the end of the path, so a translated catalogue (`/products/…`, `/it/prodotti/…`) needs one rate-limit rule per locale prefix, which exceeds the budget. Prefer a firewall rule for known abusers.
