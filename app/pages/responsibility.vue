<script setup lang="ts">
import { resolveAlt } from '#shared/utils/resolveAlt'

definePageMeta({
  headerOverlay: true,
})

const { page } = await useResponsibilityPage()

/** Кадр героя в макете: картинки в CMS пока нет, она остаётся за дизайном. */
const staticHero = {
  src: '/images/responsibility/hero.jpg',
  alt: 'Белый котёнок с голубыми глазами на руках у человека',
} as const

const hero = computed(() => {
  const image = page.value.hero?.image

  return {
    title: page.value.hero?.title || page.value.title,
    imageSrc: image || staticHero.src,
    imageAlt: image ? resolveAlt(page.value.title) : staticHero.alt,
  }
})

const breadcrumbItems = computed(() => [
  { label: 'Главная', to: '/' },
  { label: page.value.title },
])

useSeoMeta({
  title: () => page.value.seoTitle,
  description: () => page.value.seoDescription,
  ogImage: () => page.value.seoOgImage,
})
</script>

<template>
  <div :class="$style.page">
    <ResponsibilityHero
      v-bind="hero"
      :breadcrumbs="breadcrumbItems"
    />
    <ResponsibilityPrinciples
      v-if="page.features"
      v-bind="page.features"
    />
    <ResponsibilityInitiatives
      v-if="page.tabsPoints"
      v-bind="page.tabsPoints"
    />
    <ResponsibilityActivities
      v-if="page.awards"
      :awards="page.awards"
    />
  </div>
</template>

<style module lang="scss">
.page {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
}
</style>
