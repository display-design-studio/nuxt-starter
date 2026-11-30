export type HomeQueryResult = {
  _id: string
  _type: 'home'
  title: string | null
} | null

export type PageQueryResult = {
  _id: string
  _type: 'page'
  [key: string]: unknown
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
