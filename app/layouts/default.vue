<script setup lang="ts">
const { t, locale } = useI18n()
const params = computed(() => ({ lang: locale.value }))
const { data: site, error } = await useSanitySite(params)

// Never cache a page that was rendered without its chrome because the read failed.
if (error.value)
  useNoStore()
else if (site.value)
  useCacheTag(getSiteCacheTags(site.value))

const header = computed(() => site.value?.header)
const footer = computed(() => site.value?.footer)
</script>

<template>
  <div>
    <!-- Placeholder navigation until a header is published in Sanity. -->
    <nav v-if="!header" :aria-label="t('nav.main')">
      <NuxtLinkLocale to="/">
        {{ t('nav.home') }}
      </NuxtLinkLocale>
      <NuxtLinkLocale to="/hello-world">
        {{ t('nav.example') }}
      </NuxtLinkLocale>
    </nav>
    <header v-else>
      <SanityPicture v-if="header.logo?.url" :src="header.logo.url" :width="header.logo.width" :height="header.logo.height" :widths="[120, 240, 360]" sizes="160px" loading="eager" />
      <nav :aria-label="t('nav.main')">
        <template v-for="(item, index) in header.navigation ?? []" :key="index">
          <SiteLink v-if="item.label && item.href" :href="item.href" :type="item.type">
            {{ item.label }}
          </SiteLink>
        </template>
      </nav>
    </header>
    <div>
      <slot />
    </div>
    <footer v-if="footer">
      <SanityPicture v-if="footer.logo?.url" :src="footer.logo.url" :width="footer.logo.width" :height="footer.logo.height" :widths="[120, 240, 360]" sizes="160px" />
      <p v-if="footer.companyInfo">
        {{ footer.companyInfo }}
      </p>
      <nav :aria-label="t('nav.footer')">
        <template v-for="(item, index) in footer.navigation ?? []" :key="index">
          <SiteLink v-if="item.label && item.href" :href="item.href" :type="item.type">
            {{ item.label }}
          </SiteLink>
        </template>
      </nav>
      <ul v-if="footer.socials?.length">
        <li v-for="(social, index) in footer.socials" :key="index">
          <NuxtLink v-if="social.url" :to="social.url" external target="_blank" rel="noopener">
            {{ social.label }}
          </NuxtLink>
        </li>
      </ul>
    </footer>
  </div>
</template>
