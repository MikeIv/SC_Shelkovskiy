<script setup lang="ts">
import {
  aboutDesign,
  aboutFeatures,
  aboutFeaturesTitle,
  aboutHero,
  aboutLead,
  aboutStats,
} from '~/data/aboutPage'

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
      v-bind="aboutHero"
      :breadcrumbs="breadcrumbItems"
    />
    <AboutLead
      :title="page.lead.title"
      :html="page.lead.html"
      :watermark-src="aboutLead.watermarkSrc"
    />
    <div :class="$style.sections">
      <AboutDesign
        v-bind="aboutDesign"
        :stats="aboutStats"
      />
      <AboutFeatures
        v-bind="aboutFeaturesTitle"
        :items="aboutFeatures"
      />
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
