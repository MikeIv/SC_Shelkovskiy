<script setup lang="ts">
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'

defineProps<{
  title: string
  description: string
  imageSrc: string
  imageSrcMobile: string
  imageAlt: string
  breadcrumbs: UiBreadcrumbItem[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="tenants-hero-title">
    <div :class="$style.media">
      <!-- 768px — планшет из `from-tablet`: отдельный кадр из CMS только для телефона. -->
      <picture :class="$style.picture">
        <source media="(min-width: 768px)" :srcset="imageSrc">
        <img
          :class="$style.image"
          :src="imageSrcMobile"
          :alt="imageAlt"
          width="1920"
          height="770"
          decoding="async"
          fetchpriority="high"
        >
      </picture>
      <div :class="$style.dim" aria-hidden="true" />
    </div>

    <div :class="$style.chrome">
      <UiBreadcrumbs :items="breadcrumbs" variant="light" />

      <div :class="$style.copy">
        <h1 id="tenants-hero-title" :class="$style.title">
          {{ title }}
        </h1>
        <p :class="$style.desc">
          {{ description }}
        </p>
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
  color: var(--fs-color-white);
  background-color: var(--fs-color-black);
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
}

.picture {
  display: block;
  width: 100%;
  height: 100%;
}

.image {
  @include fs-media-cover;
}

.dim {
  position: absolute;
  inset: 0;
  background-color: rgb(0 0 0 / 40%);
  pointer-events: none;
}

.chrome {
  position: relative;
  z-index: z('default');
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fs-space-4);
  justify-content: space-between;
  padding: calc(var(--fs-header-height) + var(--fs-space-3))
    var(--fs-grid-margin) var(--fs-space-4);

  @include from-desktop {
    padding-top: rem(203);
    padding-bottom: rem(100);
    padding-inline: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
  }
}

.copy {
  @include fs-stack(rem(12));
  align-items: flex-start;
  max-width: rem(1335);
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  max-width: rem(1022);
  margin: 0;
  overflow-wrap: break-word;
  @include fs-text;

  @include from-desktop {
    @include fs-text-lg;
  }
}
</style>
