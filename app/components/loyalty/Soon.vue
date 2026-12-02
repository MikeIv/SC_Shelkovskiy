<script setup lang="ts">
import { footerNewsletterId } from '~/utils/siteFooter'
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'

const { title, description, imageSrc, imageSrcMobile, ctaLabel, breadcrumbs } = defineProps<{
  title: string
  description: string
  imageSrc: string
  imageSrcMobile: string
  ctaLabel: string
  breadcrumbs: UiBreadcrumbItem[]
}>()

/**
 * Ссылку кнопки админка отдаёт на `/`, а форма подписки одна на сайт и живёт в футере
 * layout — поэтому CTA не ведёт по адресу из CMS, а прокручивает к ней.
 */
function onCtaClick(): void {
  const newsletter = document.getElementById(footerNewsletterId)

  if (!newsletter) {
    return
  }

  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth'

  newsletter.scrollIntoView({ behavior, block: 'center' })
  newsletter.querySelector<HTMLInputElement>('input[type="email"]')?.focus({ preventScroll: true })
}
</script>

<template>
  <section :class="$style.root" aria-labelledby="loyalty-soon-title">
    <!-- 768px — планшет из `from-tablet`: в админке одна картинка, на мобильных кадр макета. -->
    <picture :class="$style.media" aria-hidden="true">
      <source media="(min-width: 768px)" :srcset="imageSrc">
      <img
        :class="$style.image"
        :src="imageSrcMobile"
        alt=""
        width="750"
        height="1500"
        decoding="async"
        fetchpriority="high"
      >
    </picture>

    <div :class="$style.chrome">
      <UiBreadcrumbs :items="breadcrumbs" />

      <div :class="$style.copy">
        <h1 id="loyalty-soon-title" :class="$style.title">
          {{ title }}
        </h1>
        <p v-if="description" :class="$style.note">{{ description }}</p>
        <UiButton v-if="ctaLabel" :class="$style.cta" @click="onCtaClick">
          {{ ctaLabel }}
        </UiButton>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  display: flex;
  flex-direction: column;
  @include fs-banner-height($desktop: 900, $mobile: 750);
  color: var(--fs-color-black);
  background-color: var(--fs-color-beige);
  overflow: clip;
  border-end-start-radius: rem(32);
  border-end-end-radius: rem(32);

  @include from-desktop {
    border-end-start-radius: rem(60);
    border-end-end-radius: rem(60);
  }
}

.media {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.chrome {
  position: relative;
  z-index: z('default');
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fs-space-4);
  justify-content: space-between;
  padding: calc(var(--fs-header-height) + var(--fs-space-3)) var(--fs-grid-margin)
    var(--fs-space-4);

  @include from-desktop {
    padding-top: rem(203);
    padding-bottom: rem(182);
    padding-inline: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
  }
}

.copy {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  align-items: flex-start;
  max-width: rem(1259);
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.note {
  max-width: rem(1022);
  margin: 0;
  overflow-wrap: break-word;
  @include fs-text;
}

/** На бежевом фото кнопка того же цвета растворяется: у CTA заглушки своя подложка. */
.copy .cta {
  background-color: var(--fs-color-white);
}
</style>
