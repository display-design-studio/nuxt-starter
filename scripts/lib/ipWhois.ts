/** Helpers for `scripts/ip-whois.ts`: turn an RDAP IP response into something to paste into a firewall rule. */

export interface RdapIp {
  name?: string
  startAddress?: string
  endAddress?: string
  country?: string
  cidr0_cidrs?: Array<{ v4prefix?: string, v6prefix?: string, length: number }>
  entities?: Array<{ roles?: string[], vcardArray?: [string, Array<[string, unknown, unknown, string]>] }>
}

export interface IpOwner {
  name: string
  range: string
  country: string
  cidrs: string[]
  organisation: string
}

function ipv4ToInt(ip: string) {
  return ip.split('.').reduce((total, part) => total * 256 + Number(part), 0)
}

function intToIpv4(value: number) {
  return [24, 16, 8, 0].map(shift => Math.floor(value / 2 ** shift) % 256).join('.')
}

/** Smallest list of CIDR blocks covering an inclusive IPv4 range (RIPE/APNIC answers carry a range, not CIDRs). */
export function rangeToCidrs(start: string, end: string) {
  const cidrs: string[] = []
  let current = ipv4ToInt(start)
  const last = ipv4ToInt(end)
  while (current <= last) {
    let size = 2 ** 32
    while (size > 1 && (current % size !== 0 || current + size - 1 > last))
      size /= 2
    cidrs.push(`${intToIpv4(current)}/${32 - Math.log2(size)}`)
    current += size
  }
  return cidrs
}

export function parseRdap(response: RdapIp): IpOwner {
  const start = response.startAddress ?? ''
  const end = response.endAddress ?? ''
  const fromRegistry = (response.cidr0_cidrs ?? [])
    .map(block => `${block.v4prefix ?? block.v6prefix}/${block.length}`)
  const isIpv4 = /^\d+\.\d+\.\d+\.\d+$/.test(start) && /^\d+\.\d+\.\d+\.\d+$/.test(end)
  const organisation = (response.entities ?? [])
    .filter(entity => entity.roles?.includes('registrant'))
    .flatMap(entity => entity.vcardArray?.[1] ?? [])
    .find(([field]) => field === 'fn')?.[3] ?? ''
  return {
    name: response.name ?? '',
    range: `${start} - ${end}`,
    country: response.country ?? '',
    cidrs: fromRegistry.length > 0 || !isIpv4
      ? fromRegistry
      : rangeToCidrs(start, end),
    organisation,
  }
}

/**
 * Reverse-DNS suffixes of the crawlers a site normally wants. A hostname alone is not proof (anyone can set
 * their own PTR record): confirm that the hostname resolves back to the same IP before trusting it.
 */
const SEARCH_CRAWLER_SUFFIXES = [
  '.googlebot.com',
  '.google.com',
  '.search.msn.com',
  '.crawl.yahoo.net',
  '.applebot.apple.com',
]

export function isSearchCrawlerHostname(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  return SEARCH_CRAWLER_SUFFIXES.some(suffix => host.endsWith(suffix))
}
