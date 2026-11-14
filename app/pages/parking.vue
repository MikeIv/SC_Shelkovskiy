<script setup lang="ts">
definePageMeta({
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
    <div :class="$style.lead">
      <UiBreadcrumbs :items="breadcrumbItems" />
    </div>

    <div :class="$style.sections">
      <ParkingInfo v-bind="page.hero" />

      <ParkingScheme v-if="page.scheme" v-bind="page.scheme" />

      <PageMediaText
        v-for="(block, index) in page.mediaTexts"
        :key="index"
        v-bind="block"
      />

      <ParkingPass v-if="page.tariffs" v-bind="page.tariffs" />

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
  gap: var(--fs-space-5);
  padding-top: var(--fs-space-3);
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

  @include from-desktop {
    padding-top: var(--fs-space-6);
  }
}

.lead {
  min-width: 0;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  min-width: 0;
}
</style>
