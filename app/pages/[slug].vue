<script setup lang="ts">
const route = useRoute()
const { locale } = useI18n()
const setI18nParams = useSetI18nParams()

const params = computed(() => ({
  lang: locale.value,
  slug: route.params.slug as string,
}))

const { data: page, error } = await useSanityPage(params)

if (error.value || !page.value) {
  const statusCode = error.value
    && typeof error.value === 'object'
    && 'statusCode' in error.value
    ? Number(error.value.statusCode)
    : 404

  useNoStore()
  throw createError({
    statusCode,
    statusMessage: statusCode === 404
      ? 'Page not found'
      : 'Failed to load page content',
  })
}

if (page.value) {
  // Translated slugs drive the language switcher and the hreflang/canonical alternates. The generated
  // `LocaleSlug` only has the Studio's languages as keys; index it by the active locale codes.
  const slugs = page.value.slug as Record<string, { current?: string | null } | null | undefined> | null
  setI18nParams(Object.fromEntries(
    SUPPORTED_LOCALES.flatMap((code) => {
      const slug = slugs?.[code]?.current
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
    title: asString(page.value.seo?.title) || asString(page.value.title),
    description: asString(page.value.seo?.description) || asString(page.value.description),
    ogImage: asString(page.value.seo?.image),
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
