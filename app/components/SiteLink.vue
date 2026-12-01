<script setup lang="ts">
// Navigation link from the site chrome: internal pages go through NuxtLinkLocale (it adds the locale
// prefix to the path the query resolved), external and file links stay absolute.
defineProps<{
  href: string
  type?: 'internal' | 'external' | 'file' | null
}>()
</script>

<template>
  <NuxtLinkLocale v-if="type === 'internal'" :to="href">
    <slot />
  </NuxtLinkLocale>
  <NuxtLink v-else :to="href" external>
    <slot />
  </NuxtLink>
</template>
