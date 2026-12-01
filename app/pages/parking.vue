<script setup lang="ts">
definePageMeta({
  headerOverlay: true,
  patternSide: 'right',
})

const { page } = await useParkingPage()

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
    <ParkingInfo
      v-bind="page.hero"
      :breadcrumbs="breadcrumbItems"
    />

    <div :class="$style.sections">
      <ParkingScheme v-if="page.scheme" v-bind="page.scheme" />

      <PageMediaText
        v-for="(block, index) in page.mediaTexts"
        :key="index"
        variant="card"
        v-bind="block"
      />

      <ParkingPass v-if="page.tariffs" v-bind="page.tariffs" />

      <ParkingSteps
        v-if="page.steps"
        v-bind="page.steps"
      />

      <ParkingSpecial
        v-if="page.benefits.length"
        :blocks="page.benefits"
      />
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.page {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  min-width: 0;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  min-width: 0;
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );
}
</style>