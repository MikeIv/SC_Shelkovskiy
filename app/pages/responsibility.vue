<script setup lang="ts">
definePageMeta({
  headerOverlay: true,
})

const { page } = await useResponsibilityPage()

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
      :title="page.title"
      image-src="/images/responsibility/hero.jpg"
      image-alt="Белый котёнок с голубыми глазами на руках у человека"
      :breadcrumbs="breadcrumbItems"
    />
    <ResponsibilityPrinciples />
    <ResponsibilityInitiatives />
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
