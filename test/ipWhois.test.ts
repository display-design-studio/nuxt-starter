import { describe, expect, test } from 'bun:test'
import { isSearchCrawlerHostname, parseRdap, rangeToCidrs } from '../scripts/lib/ipWhois'

describe('ip whois helpers', () => {
  test('converts an inclusive IPv4 range to the smallest CIDR list', () => {
    expect(rangeToCidrs('202.61.224.0', '202.61.239.255')).toEqual(['202.61.224.0/20'])
    expect(rangeToCidrs('148.251.41.160', '148.251.41.191')).toEqual(['148.251.41.160/27'])
    expect(rangeToCidrs('146.59.86.0', '146.59.87.255')).toEqual(['146.59.86.0/23'])
    expect(rangeToCidrs('45.84.141.8', '45.84.141.15')).toEqual(['45.84.141.8/29'])
    expect(rangeToCidrs('10.0.0.1', '10.0.0.1')).toEqual(['10.0.0.1/32'])
  })

  test('splits a range that is not one aligned block', () => {
    expect(rangeToCidrs('10.0.0.0', '10.0.0.5')).toEqual(['10.0.0.0/30', '10.0.0.4/31'])
  })

  test('prefers the registry CIDRs and falls back to the computed range', () => {
    const arin = parseRdap({
      name: 'EXAMPLE-NET',
      startAddress: '203.0.0.0',
      endAddress: '203.0.63.255',
      country: 'US',
      cidr0_cidrs: [
        { v4prefix: '203.0.0.0', length: 18 },
      ],
      entities: [
        {
          roles: ['registrant'],
          vcardArray: [
            'vcard',
            [
              ['fn', {}, 'text', 'Example Hosting'],
            ],
          ],
        },
      ],
    })
    expect(arin.cidrs).toEqual(['203.0.0.0/18'])
    expect(arin.organisation).toBe('Example Hosting')

    const ripe = parseRdap({
      name: 'VPS',
      startAddress: '146.59.86.0',
      endAddress: '146.59.87.255',
      country: 'PL',
    })
    expect(ripe.cidrs).toEqual(['146.59.86.0/23'])
    expect(ripe.organisation).toBe('')
  })

  test('recognises search-crawler reverse hostnames only', () => {
    expect(isSearchCrawlerHostname('crawl-66-249-66-1.googlebot.com.')).toBe(true)
    expect(isSearchCrawlerHostname('msnbot-40-77-167-1.search.msn.com')).toBe(true)
    expect(isSearchCrawlerHostname('server.example-hosting.com')).toBe(false)
    expect(isSearchCrawlerHostname('evil-googlebot.com.attacker.net')).toBe(false)
  })
})
