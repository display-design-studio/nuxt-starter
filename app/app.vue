<script setup lang="ts">
// i18n v10 only emits hreflang when asked. Keep the alternates (including x-default) and let
// Nuxt SEO own the canonical link; translated slugs come from `useSetI18nParams` in the page.
const localeHead = useLocaleHead({
  seo: { canonicalQueries: [] },
})

useHead(() => ({
  link: (localeHead.value.link ?? []).filter(link => link.rel === 'alternate' && link.hreflang),
}))
</script>

<template>
  <NuxtAnnouncer />
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
