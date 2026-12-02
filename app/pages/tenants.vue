<script setup lang="ts">
import {
  tenantsContactsDecorSrc,
  tenantsPrivacyHref,
  tenantsTradeProfiles,
} from '~/data/tenantsPage'

definePageMeta({
  headerOverlay: true,
})

const { page } = await useTenantsPage()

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
    <div
      :class="$style.watermark"
      aria-hidden="true"
    />

    <TenantsHero
      v-bind="page.hero"
      :breadcrumbs="breadcrumbItems"
    />

    <div :class="$style.stack">
      <div v-if="page.stats" :class="$style.page">
        <TenantsStats v-bind="page.stats" />
      </div>

      <div v-if="page.advantages" :class="$style.page">
        <TenantsAdvantages v-bind="page.advantages" />
      </div>

      <div v-if="page.form" :class="$style.page">
        <TenantsApply
          :title="page.form.title"
          :kind="page.form.kind"
          :privacy-href="tenantsPrivacyHref"
          :contact="page.contactCard"
          :contacts-decor-src="tenantsContactsDecorSrc"
          :trade-profiles="tenantsTradeProfiles"
        />
      </div>
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  overflow: clip;
}

.watermark {
  position: absolute;
  top: rem(750);
  left: 50%;
  width: min(100%, rem(600));
  height: min(100%, rem(600));
  background-color: var(--fs-color-ornament);
  pointer-events: none;
  mask: url('/images/ornament/pattern.svg') center / contain no-repeat;
  transform: translate(-50%, -10%);

  @include from-tablet {
    top: rem(780);
    width: rem(900);
    height: rem(900);
  }

  @include from-desktop {
    top: rem(488);
    width: rem(1348);
    height: rem(1344);
    transform: translateX(-50%);
  }
}

.stack {
  position: relative;
  z-index: z('default');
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
</style>
