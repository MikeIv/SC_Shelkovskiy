<script setup lang="ts">
import {
  loyaltyBenefitItems,
  loyaltyBenefits,
  loyaltyCta,
  loyaltyHero,
  loyaltyJoin,
  loyaltyJoinSteps,
  loyaltyLevelItems,
  loyaltyLevels,
  loyaltyPointSteps,
  loyaltyPoints,
  loyaltyStoreLinks,
} from '~/data/loyaltyPage'

/**
 * Шапка лежит на фото-плашке, как в макете; фон светлый — текст чёрный.
 * При возврате согласованного контента (флаг ниже) снять meta или учесть
 * высоту шапки в `LoyaltyHero`.
 */
definePageMeta({
  headerOverlay: true,
  headerVariant: 'black',
})

const { page } = await useLoyaltyPage()

const layout = useLayoutStore()

/**
 * Контент страницы согласовывает дизайнер (Figma 3384:42120 / 3384:42130 / 3384:42110) —
 * показываем заглушку «Скоро!» из первого блока CMS. Блоки ниже не удалены: после
 * утверждения поставить флаг в `true` и убрать ветку заглушки.
 */
const contentApproved = false

const storeLinks = computed(() =>
  loyaltyStoreLinks.flatMap((link) => {
    const fromApi = layout.apps.find((app) => app.id === link.id)
    if (!fromApi) return []

    return [{ ...link, href: fromApi.href, label: fromApi.label }]
  }),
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
  <LoyaltySoon
    v-if="!contentApproved"
    v-bind="page.hero"
    :breadcrumbs="breadcrumbItems"
  />

  <div
    v-else
    :class="$style.root"
  >
    <LoyaltyHero
      v-bind="loyaltyHero"
      :store-links="storeLinks"
      :breadcrumbs="breadcrumbItems"
    />

    <div :class="[$style.page, $style.stack]">
      <LoyaltyBenefits
        v-bind="loyaltyBenefits"
        :items="loyaltyBenefitItems"
      />
      <LoyaltyJoin
        v-bind="loyaltyJoin"
        :steps="loyaltyJoinSteps"
        :store-links="storeLinks"
      />
    </div>

    <LoyaltyPoints
      v-bind="loyaltyPoints"
      :steps="loyaltyPointSteps"
    />

    <div :class="[$style.page, $style.stack]">
      <LoyaltyLevels
        v-bind="loyaltyLevels"
        :items="loyaltyLevelItems"
      />
      <LoyaltyCta
        v-bind="loyaltyCta"
        :store-links="storeLinks"
      />
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
}

.page {
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );
}

.stack {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  min-width: 0;
}
</style>
