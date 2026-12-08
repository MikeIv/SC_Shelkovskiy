<script setup lang="ts">
definePageMeta({
  headerOverlay: true,
})

const { page, pending, error } = await useResponsibilityPage()

const heroLoading = computed(
  () => pending.value || (import.meta.server && error.value != null),
)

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
      v-bind="page.hero"
      :breadcrumbs="breadcrumbItems"
      :loading="heroLoading"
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
@use 'tools' as *;
.page {
  @include fs-stack(var(--fs-space-section));
}
</style>
