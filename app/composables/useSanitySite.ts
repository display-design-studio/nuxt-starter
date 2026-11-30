import type { MaybeRef } from 'vue'
import type { SiteQueryResult } from '#sanity-types'
import { reactive, toValue } from 'vue'

export function useSanitySite(params: MaybeRef<Pick<SanityQueryParams, 'lang'>>) {
  const visualEditingState = useSanityVisualEditingState()
  const isPreview = computed(() => Boolean(visualEditingState?.enabled))
  const previewParams = reactive({
    get lang() {
      return toValue(params).lang
    },
    get prefix() {
      return localePrefix(toValue(params).lang)
    },
  })

  if (isPreview.value) {
    return useSanityQuery<SiteQueryResult>(siteQuery, previewParams)
  }

  return useFetch<SiteQueryResult>('/api/sanity/site', {
    query: () => toValue(params),
    key: 'sanity-site',
  })
}
