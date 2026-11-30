<script setup lang="ts">
// Responsive <img> for Sanity CDN images: width ladder, automatic format, intrinsic size
// (prevents layout shift) and lazy loading. Other URLs render as a plain image.
const props = withDefaults(defineProps<{
  src: string
  width?: number | null
  height?: number | null
  alt?: string
  sizes?: string
  widths?: readonly number[]
  loading?: 'lazy' | 'eager'
}>(), {
  width: null,
  height: null,
  alt: '',
  sizes: '100vw',
  widths: () => IMAGE_WIDTHS,
  loading: 'lazy',
})

const srcset = computed(() => sanityImageSrcset(props.src, props.width, props.widths))
const fallback = computed(() => srcset.value
  ? sanityImageUrl(props.src, props.width ?? props.widths[props.widths.length - 1] ?? 1280)
  : props.src)
</script>

<template>
  <img
    :src="fallback"
    :srcset="srcset"
    :sizes="srcset ? sizes : undefined"
    :width="width ?? undefined"
    :height="height ?? undefined"
    :alt="alt"
    :loading="loading"
    decoding="async"
  >
</template>
