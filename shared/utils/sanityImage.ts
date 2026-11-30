/** Width ladder used for responsive Sanity images. */
export const IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1920] as const

const SANITY_CDN_HOST = 'cdn.sanity.io'

function isSanityImage(url: URL) {
  return url.hostname === SANITY_CDN_HOST
}

/** Sanity CDN URL resized to `width` with automatic format (AVIF/WebP) negotiation. */
export function sanityImageUrl(src: string, width: number, quality = 75) {
  let url: URL
  try {
    url = new URL(src)
  }
  catch {
    return src
  }
  if (!isSanityImage(url))
    return src

  url.searchParams.set('w', String(Math.round(width)))
  url.searchParams.set('auto', 'format')
  url.searchParams.set('q', String(quality))
  return url.toString()
}

/**
 * `srcset` for a Sanity image: ladder widths up to the intrinsic width (never upscaled), plus the
 * intrinsic width itself. Non-Sanity URLs return `undefined` (use the plain `src`).
 */
export function sanityImageSrcset(src: string, intrinsicWidth?: number | null, widths: readonly number[] = IMAGE_WIDTHS) {
  try {
    if (!isSanityImage(new URL(src)))
      return undefined
  }
  catch {
    return undefined
  }

  const candidates = intrinsicWidth
    ? [
        ...new Set([
          ...widths.filter(width => width < intrinsicWidth),
          intrinsicWidth,
        ]),
      ]
    : [...widths]
  return candidates
    .sort((a, b) => a - b)
    .map(width => `${sanityImageUrl(src, width)} ${Math.round(width)}w`)
    .join(', ')
}
