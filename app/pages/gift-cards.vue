<script setup lang="ts">
/** Прозрачная шапка поверх героя (как `/tenants`); светлый фон — тёмная типографика в header. */
definePageMeta({
  headerOverlay: true,
  headerVariant: 'black',
})

const { page } = await useGiftCardsPage()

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
  <div :class="$style.root">
    <GiftCardsHero
      v-bind="page.hero"
      :breadcrumbs="breadcrumbItems"
    />

    <div v-if="page.features" :class="$style.page">
      <GiftCardsFeatures v-bind="page.features" />
    </div>

    <GiftCardsHow
      v-if="page.how"
      v-bind="page.how"
    />

    <div v-if="page.faq" :class="$style.page">
      <GiftCardsFaq v-bind="page.faq" />
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-section));
}

.page {
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );
}
</style>
