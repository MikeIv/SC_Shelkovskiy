<script setup lang="ts">
import type { PageMediaTextPosition } from '#shared/types/page'
import { resolveAlt } from '#shared/utils/resolveAlt'

const { title, html, image, imagePosition } = defineProps<{
  title: string
  /** HTML из CMS: маппер отдаёт его после `sanitizeApiHtml`. */
  html: string
  image: string
  imagePosition: PageMediaTextPosition
}>()

const imageAlt = computed(() => resolveAlt(title))
</script>

<template>
  <section :class="$style.root" :data-position="imagePosition">
    <div :class="$style.media">
      <img
        :class="$style.image"
        :src="image"
        :alt="imageAlt"
        width="636"
        height="500"
        loading="lazy"
        decoding="async"
      >
    </div>

    <div :class="$style.content">
      <h2 v-if="title" :class="$style.title">{{ title }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
      <div v-if="html" :class="$style.html" v-html="html" />
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;

  @include from-desktop {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: rem(80);
    align-items: center;
  }
}

.media {
  width: 100%;
  max-width: rem(636);
  overflow: clip;

  @include from-desktop {
    grid-row: 1;
    grid-column: 1;
  }
}

.image {
  display: block;
  width: 100%;
  aspect-ratio: 636 / 500;
  border-radius: rem(32);
  object-fit: cover;

  @include from-desktop {
    border-radius: rem(60);
  }
}

.content {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;

  @include from-desktop {
    grid-row: 1;
    grid-column: 2;
  }
}

.root[data-position='right'] .media {
  @include from-desktop {
    grid-column: 2;
  }
}

.root[data-position='right'] .content {
  @include from-desktop {
    grid-column: 1;
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.html {
  @include fs-text-lg;
  overflow-wrap: break-word;

  p {
    margin: 0;

    & + p {
      margin-top: var(--fs-space-2);
    }
  }
}
</style>
