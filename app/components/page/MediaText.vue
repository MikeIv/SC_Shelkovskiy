<script setup lang="ts">
import type { PageMediaTextPosition } from '#shared/types/page'
import { resolveAlt } from '#shared/utils/resolveAlt'

const {
  title,
  html,
  image,
  imagePosition,
  variant = 'default',
} = defineProps<{
  title: string
  /** HTML из CMS: маппер отдаёт его после `sanitizeApiHtml`. */
  html: string
  image: string
  imagePosition: PageMediaTextPosition
  variant?: 'default' | 'card'
}>()

const imageAlt = computed(() => resolveAlt(title))
</script>

<template>
  <section
    :class="[$style.root, variant === 'card' ? $style.card : undefined]"
    :data-position="imagePosition"
    :data-variant="variant"
  >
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
  @include fs-stack(var(--fs-space-3));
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
  border-radius: var(--fs-radius-3xl);
  object-fit: cover;

  @include from-desktop {
    border-radius: var(--fs-radius-4xl);
  }
}

.content {
  @include fs-stack(var(--fs-space-3));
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

.card {
  @include fs-stack(0);
  border-radius: var(--fs-radius-3xl);
  background-color: var(--fs-color-light);
  overflow: clip;
  @include from-desktop {
    display: grid;
    grid-template-columns: 48.4% 39.9%;
    column-gap: 3.2%;
    align-items: center;
  }
}

.card .media {
  width: 100%;
  max-width: none;
}
.card[data-position] .media {
  @include from-desktop {
    grid-column: 1;
  }
}

.card .image {
  aspect-ratio: 343 / 215;
  border-radius: var(--fs-radius-3xl);

  @include from-desktop {
    aspect-ratio: 755 / 475;
  }
}

.card .content {
  gap: var(--fs-space-2);
  padding: var(--fs-space-3) var(--fs-space-2);

  @include from-desktop {
    gap: var(--fs-space-3);
    padding: 0;
  }
}

.card[data-position] .content {
  @include from-desktop {
    grid-column: 2;
  }
}

.card .title {
  @include fs-h2;
}

.card .html {
  @include fs-text;

  @include from-desktop {
    @include fs-text-lg;
  }
}
</style>
