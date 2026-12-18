import type { RdapIp } from './lib/ipWhois'
/**
 * Who owns an IP? Prints the registered owner, range and CIDR blocks of each address, plus a verified
 * search-crawler check, so you can decide what to put in a Netlify Firewall Traffic Rule
 * (see docs/wiki/abuse-playbook.md). Read-only: it only queries the public RDAP service (rdap.org
 * redirects to the right regional registry) and DNS.
 *
 * Usage:
 *   bun scripts/ip-whois.ts 203.0.113.7 198.51.100.20
 *
 * The addresses you pass are sent to rdap.org and your DNS resolver. Do not pass personal visitor IPs
 * you have no reason to look up.
 */
import { promises as dns } from 'node:dns'
import process from 'node:process'
import { isSearchCrawlerHostname, parseRdap } from './lib/ipWhois'

const ips = process.argv.slice(2)
if (ips.length === 0) {
  console.log('Usage: bun scripts/ip-whois.ts <ip> [<ip> ...]')
  process.exit(0)
}

/** True only when the reverse hostname is a search-crawler hostname AND resolves back to the same IP. */
async function isVerifiedSearchCrawler(ip: string) {
  try {
    const hostnames = await dns.reverse(ip)
    for (const hostname of hostnames.filter(isSearchCrawlerHostname)) {
      const forward = [
        ...await dns.resolve4(hostname).catch(() => []),
        ...await dns.resolve6(hostname).catch(() => []),
      ]
      if (forward.includes(ip))
        return hostname
    }
  }
  catch {}
  return ''
}

for (const ip of ips) {
  const response = await fetch(`https://rdap.org/ip/${encodeURIComponent(ip)}`, {
    headers: { accept: 'application/rdap+json' },
    redirect: 'follow',
  })
  if (!response.ok) {
    console.log(`${ip}\n  lookup failed: HTTP ${response.status}\n`)
    continue
  }
  const owner = parseRdap(await response.json() as RdapIp)
  const crawler = await isVerifiedSearchCrawler(ip)
  console.log(ip)
  console.log(`  owner:   ${owner.organisation || '(not listed)'}`)
  console.log(`  network: ${owner.name} ${owner.range} ${owner.country}`.trimEnd())
  console.log(`  cidrs:   ${owner.cidrs.join(', ') || '(none)'}`)
  console.log(crawler
    ? `  VERIFIED SEARCH CRAWLER (${crawler}): do not block`
    : '  not a verified search crawler')
  console.log('')
}
