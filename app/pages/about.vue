<script setup lang="ts">
definePageMeta({
  headerOverlay: true,
})

const { page } = await useAboutPage()

const breadcrumbItems = [
  { label: 'Главная', to: '/' },
  { label: 'О нас' },
]

useSeoMeta({
  title: 'О нас',
})
</script>

<template>
  <div>
    <AboutHero
      v-bind="page.hero"
      :breadcrumbs="breadcrumbItems"
    />
    <AboutLead v-bind="page.lead" />
    <div :class="$style.sections">
      <AboutDesign v-bind="page.design" />
      <AboutFeatures v-bind="page.features" />
      <HomeBrands :rows="page.brands" :is-demo="page.brandsDemo" flush />
      <HomeLoyalty :items="page.promo" :is-demo="page.promoDemo" flush />
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.sections {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
}
</style>
