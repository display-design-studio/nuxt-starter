<script setup lang="ts">
import type { RedirectQueryResult } from '#sanity-types'

const route = useRoute()
const { locale } = useI18n()
const setI18nParams = useSetI18nParams()
const visualEditingState = useSanityVisualEditingState()

const params = computed(() => ({
  lang: locale.value,
  slug: route.params.slug as string,
}))

const { data: page, error } = await useSanityPage(params)
let redirected = false

if (error.value || !page.value) {
  const statusCode = error.value
    && typeof error.value === 'object'
    && 'statusCode' in error.value
    ? Number(error.value.statusCode)
    : 404

  // An editor-managed redirect keeps an old URL working after a slug change.
  const redirect = statusCode === 404 && !visualEditingState?.enabled
    ? await $fetch<RedirectQueryResult>('/api/sanity/redirect', {
        query: { path: route.path },
      }).catch(() => null)
    : null

  if (redirect) {
    useCacheTag(getRedirectCacheTags(redirect))
    redirected = true
    await navigateTo(redirect.to, {
      redirectCode: redirect.permanent
        ? 301
        : 302,
      external: /^https?:\/\//.test(redirect.to),
    })
  }
  else {
    useNoStore()
    throw createError({
      statusCode,
      statusMessage: statusCode === 404
        ? 'Page not found'
        : 'Failed to load page content',
    })
  }
}

if (!redirected && page.value) {
  // Translated slugs drive the language switcher and the hreflang/canonical alternates.
  setI18nParams(Object.fromEntries(
    SUPPORTED_LOCALES.flatMap((code) => {
      const slug = page.value?.slug?.[code]?.current
      return slug
        ? [
            [
              code,
              { slug },
            ],
          ]
        : []
    }),
  ))
  useSeoMeta({
    title: page.value.seo?.title || page.value.title,
    description: page.value.seo?.description || page.value.description,
    ogImage: page.value.seo?.image,
  })
  useCacheTag(getPageCacheTags(page.value))
}
</script>

<template>
  <div v-if="page">
    <h1>Data:</h1>
    <pre>{{ page }}</pre>
  </div>
</template>
