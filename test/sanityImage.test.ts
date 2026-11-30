import { describe, expect, test } from 'bun:test'
import { IMAGE_WIDTHS, sanityImageSrcset, sanityImageUrl } from '../shared/utils/sanityImage'

const src = 'https://cdn.sanity.io/images/p/production/abc-1200x600.png'

describe('sanity image helpers', () => {
  test('adds width, automatic format and quality to Sanity CDN urls', () => {
    const url = new URL(sanityImageUrl(src, 480))
    expect(url.searchParams.get('w')).toBe('480')
    expect(url.searchParams.get('auto')).toBe('format')
    expect(url.searchParams.get('q')).toBe('75')
  })

  test('keeps existing parameters and leaves foreign or invalid urls untouched', () => {
    expect(new URL(sanityImageUrl(`${src}?rect=0,0,10,10`, 320)).searchParams.get('rect')).toBe('0,0,10,10')
    expect(sanityImageUrl('https://example.com/a.png', 320)).toBe('https://example.com/a.png')
    expect(sanityImageUrl('/local.png', 320)).toBe('/local.png')
    expect(sanityImageSrcset('https://example.com/a.png', 800)).toBeUndefined()
  })

  test('never upscales: ladder widths below the intrinsic width, plus the intrinsic width', () => {
    const entries = sanityImageSrcset(src, 1200)!.split(', ').map(entry => entry.split(' ')[1])
    expect(entries).toEqual([
      '320w',
      '480w',
      '640w',
      '960w',
      '1200w',
    ])
  })

  test('without an intrinsic width the full ladder is used', () => {
    expect(sanityImageSrcset(src)!.split(', ')).toHaveLength(IMAGE_WIDTHS.length)
  })
})
