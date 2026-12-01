<script setup lang="ts">
import type { NewsCardItem, NewsCardLayout } from '#shared/types/news'
import { getNewsDetailPath } from '#shared/utils/newsPath'

const props = withDefaults(
  defineProps<{
    item: NewsCardItem
    layout?: NewsCardLayout
  }>(),
  {
    layout: 'catalog',
  },
)

const linkTarget = computed(() => props.item.to ?? getNewsDetailPath(props.item.id))
const mediaSrc = useMediaSrc()
const cardImage = computed(() => mediaSrc(props.item.imageSrc, 960))
/** Логотип издания вместо названия: половинный размер хватает для сетчатки. */
const sourceLogo = computed(() =>
  props.item.sourceLogoSrc ? mediaSrc(props.item.sourceLogoSrc, 320) : '',
)
</script>

<template>
  <NuxtLink
    :to="linkTarget"
    :class="$style.root"
    :data-layout="layout"
  >
    <div :class="$style.media">
      <img
        v-if="item.imageSrc"
        :class="$style.image"
        :src="cardImage"
        :alt="item.imageAlt || item.title"
        loading="lazy"
        decoding="async"
      >
      <div v-else :class="$style.imagePlaceholder" aria-hidden="true">
        <UiLogo :class="$style.imageFallback" />
      </div>
    </div>

    <div :class="$style.body">
      <div :class="$style.meta">
        <UiTag :variant="item.tagVariant">{{ item.tagLabel }}</UiTag>
        <span :class="$style.date">{{ item.date }}</span>
      </div>

      <div :class="$style.copy">
        <!-- Строка источника: логотип издания из CMS, без него — название текстом. -->
        <img
          v-if="sourceLogo"
          :class="$style.categoryLogo"
          :src="sourceLogo"
          :alt="item.category"
          loading="lazy"
          decoding="async"
        >
        <p v-else :class="$style.category">{{ item.category }}</p>
        <h3 :class="$style.title">{{ item.title }}</h3>
      </div>
    </div>
  </NuxtLink>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  color: inherit;
  text-decoration: none;
  overflow: clip;

  &[data-layout='slider'] {
    @include from-desktop {
      height: auto;
    }
  }
}

.media {
  flex-shrink: 0;
  width: 100%;
  height: rem(240);
  border-radius: rem(24);
  overflow: clip;
}

.image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.imagePlaceholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background-color: var(--fs-color-light);
}

.imageFallback {
  width: rem(120);
  opacity: 0.25;

  @include from-desktop {
    width: rem(160);
  }
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  padding-top: var(--fs-space-2);
}

.meta {
  display: flex;
  gap: var(--fs-space-2);
  align-items: center;
  justify-content: space-between;
}

.date {
  flex-shrink: 0;
  @include fs-text-md;
  color: var(--fs-color-black);
  white-space: nowrap;
}

.copy {
  display: flex;
  flex-direction: column;
  gap: rem(4);
  min-width: 0;
}

.category {
  margin: 0;
  @include fs-text-md;
  color: var(--fs-color-gray);
  text-transform: uppercase;
}

/* Логотип издания в строке источника: высота соразмерна тексту `category`. */
.categoryLogo {
  display: block;
  width: auto;
  max-width: rem(160);
  height: rem(20);
  object-fit: contain;
  object-position: left center;
}

.title {
  margin: 0;
  @include fs-h4;
  @include fs-line-clamp(3);
  color: var(--fs-color-black);
}

@include from-desktop {
  .media {
    height: rem(380);
    border-radius: rem(32);
  }

  .root[data-layout='slider'] .media {
    @include fs-carousel-media-ratio(504, 380);
    height: auto;
    border-radius: rem(32);
  }

  .copy {
    gap: var(--fs-space-1);
  }

  .categoryLogo {
    max-width: rem(200);
    height: rem(24);
  }

  @media (hover: hover) {
    .image {
      transition: transform 0.45s ease;
    }

    .root:hover .image {
      transform: scale(1.14);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .image {
    transition: none;
    transform: none;
  }
}
</style>
