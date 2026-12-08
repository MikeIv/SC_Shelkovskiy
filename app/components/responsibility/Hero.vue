<script setup lang="ts">
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'

const { title, imageSrc, imageSrcMobile, imageAlt, breadcrumbs, loading } = defineProps<{
  title: string
  imageSrc: string
  imageSrcMobile: string
  imageAlt: string
  breadcrumbs: UiBreadcrumbItem[]
  loading?: boolean
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="responsibility-hero-title">
    <!-- 768px — планшет из `from-tablet`: отдельный кадр из CMS только для телефона. -->
    <picture v-if="!loading" :class="$style.media">
      <source media="(min-width: 768px)" :srcset="imageSrc">
      <img
        :class="$style.image"
        :src="imageSrcMobile"
        :alt="imageAlt"
        width="1280"
        height="854"
        fetchpriority="high"
      >
    </picture>
    <div v-else :class="$style.skeleton" aria-hidden="true" />
    <div :class="$style.dim" aria-hidden="true" />

    <div :class="$style.chrome">
      <UiBreadcrumbs :items="breadcrumbs" variant="light" />

      <h1 id="responsibility-hero-title" :class="$style.title">
        {{ title }}
      </h1>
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
  border-end-start-radius: var(--fs-radius-3xl);
  border-end-end-radius: var(--fs-radius-3xl);

  @include from-desktop {
    border-end-start-radius: var(--fs-radius-4xl);
    border-end-end-radius: var(--fs-radius-4xl);
  }
}

.media {
  position: absolute;
  inset: 0;
}

.skeleton {
  position: absolute;
  inset: 0;
  background-color: rgb(255 255 255 / 8%);
  animation: skeleton-pulse 1.6s ease-in-out infinite;
}

.image {
  position: absolute;
  inset: 0;
  @include fs-media-cover;

  /* Кадр макета отражает фото по горизонтали. */
  transform: scaleX(-1);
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

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;

  @include from-desktop {
    max-width: rem(1335);
  }
}

@keyframes skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.45;
  }
}
</style>
