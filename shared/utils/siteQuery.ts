import { defineQuery } from 'groq'
import { getDocumentCacheTags } from './cacheDependencies'

/**
 * GROQ query for the site chrome: the `header` and `footer` singletons.
 *
 * @remarks
 * Used by `server/api/sanity/site.get.ts` and, in preview, by `useSanitySite`.
 * Requires `$lang` and `$prefix` (the URL prefix of the locale, `''` for the default one; see
 * `localePrefix`). Localized fields (`label`, `companyInfo`) are projected with `[$lang]`. Each
 * navigation item carries a ready-to-use `href` (internal page/home path, external URL or file URL;
 * `null` when the target is unpublished or has no slug in the locale) and `internalId`, the
 * referenced document, which is a cache dependency of the chrome (see `getSiteCacheTags`).
 *
 * @returns `SiteQueryResult` — both parts are `null` until published.
 */
export const siteQuery = defineQuery(`{
  "header": *[_type == "header"][0]{
    _id,
    "logo": logo.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
    "navigation": navigation[]{
      "label": label[$lang],
      "internalId": ref.internalRef._ref,
      "href": select(
        ref.type == "internal" => ref.internalRef->{
          "path": select(
            _type == "home" => select($prefix == "" => "/", $prefix),
            defined(slug[$lang].current) => $prefix + "/" + slug[$lang].current
          )
        }.path,
        ref.type == "external" => ref.externalRef,
        ref.type == "file" => ref.fileRef.asset->url
      )
    }
  },
  "footer": *[_type == "footer"][0]{
    _id,
    "logo": logo.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
    "companyInfo": companyInfo[$lang],
    "navigation": navigation[]{
      "label": label[$lang],
      "internalId": ref.internalRef._ref,
      "href": select(
        ref.type == "internal" => ref.internalRef->{
          "path": select(
            _type == "home" => select($prefix == "" => "/", $prefix),
            defined(slug[$lang].current) => $prefix + "/" + slug[$lang].current
          )
        }.path,
        ref.type == "external" => ref.externalRef,
        ref.type == "file" => ref.fileRef.asset->url
      )
    },
    "socials": socials[]{label, url}
  }
}`)

interface NavigationItem { internalId?: string | null }
interface SiteChrome {
  header?: { _id: string, navigation?: NavigationItem[] | null } | null
  footer?: { _id: string, navigation?: NavigationItem[] | null } | null
}

/**
 * Dependencies of every response that renders the chrome: the singleton documents, every page
 * their navigation links to (a slug change alters the link), and both collections so that a
 * first publication or replacement of a singleton (`[0]` selection) invalidates cached pages.
 */
export function getSiteCacheTags(site: SiteChrome) {
  const parts = [site.header, site.footer].filter(part => part != null)
  const linked = parts.flatMap(part => part.navigation ?? [])
    .map(item => item.internalId)
    .filter((id): id is string => typeof id === 'string')
  return getDocumentCacheTags([
    ...parts,
    ...linked.map(_id => ({ _id })),
  ], ['header', 'footer'])
}
