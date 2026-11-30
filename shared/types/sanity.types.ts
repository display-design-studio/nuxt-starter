export type HomeQueryResult = {
  _id: string
  _type: 'home'
  title: string | null
} | null

export type PageQueryResult = {
  _id: string
  _type: 'page'
  title: string | null
  slug: Record<string, { current?: string | null } | null> | null
  description: string | null
  content: unknown[] | null
  seo: { title: string | null, description: string | null, image: string | null } | null
} | null

export type RedirectQueryResult = {
  _id: string
  to: string
  permanent: boolean
} | null

interface SiteNavigationItem {
  label: string | null
  internalId: string | null
  href: string | null
}

interface SiteLogo {
  url: string | null
  width: number | null
  height: number | null
}

export interface SiteQueryResult {
  header: {
    _id: string
    logo: SiteLogo | null
    navigation: SiteNavigationItem[] | null
  } | null
  footer: {
    _id: string
    logo: SiteLogo | null
    companyInfo: string | null
    navigation: SiteNavigationItem[] | null
    socials: Array<{ label: string | null, url: string | null }> | null
  } | null
}
