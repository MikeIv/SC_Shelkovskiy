<script setup lang="ts">
import type { AwardsDetailItem } from '#shared/types/awards'

const props = defineProps<{
  item: AwardsDetailItem
}>()

/** Картинки API (`/storage/…` стенда) идут через ipx: прямой запрос к хранилищу без Basic не отдаётся. */
const mediaSrc = useMediaSrc()
const imageSrc = computed(() => mediaSrc(props.item.imageSrc, 1536))

/** Кадр колонки обрезан aspect-ratio, а документы в CMS бывают вертикальными: полный вид — в лайтбоксе. */
const lightboxOpen = ref(false)
const lightboxImages = computed(() => (imageSrc.value ? [imageSrc.value] : []))
const openLabel = computed(() =>
  props.item.imageAlt
    ? `Открыть изображение целиком: ${props.item.imageAlt}`
    : 'Открыть изображение целиком',
)
</script>

<template>
  <article :class="$style.root">
    <header :class="$style.header">
      <time
        v-if="item.date"
        :class="$style.date"
        :datetime="item.dateIso"
      >
        {{ item.date }}
      </time>
      <h1 :class="$style.title">{{ item.title }}</h1>
    </header>

    <div
      v-if="item.subtitle || item.bodyHtml || item.paragraphs.length || imageSrc"
      :class="$style.layout"
    >
      <div
        v-if="item.subtitle || item.bodyHtml || item.paragraphs.length"
        :class="$style.content"
      >
        <h2
          v-if="item.subtitle"
          :class="$style.subtitle"
        >
          {{ item.subtitle }}
        </h2>
        <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
        <div v-if="item.bodyHtml" :class="$style.body" v-html="item.bodyHtml" />
        <div
          v-else-if="item.paragraphs.length"
          :class="$style.paragraphs"
        >
          <p
            v-for="(paragraph, index) in item.paragraphs"
            :key="index"
          >
            {{ paragraph }}
          </p>
        </div>
      </div>

      <div
        v-if="imageSrc"
        :class="$style.media"
      >
        <button
          type="button"
          :class="$style.hit"
          :aria-label="openLabel"
          @click="lightboxOpen = true"
        >
          <img
            :class="$style.image"
            :src="imageSrc"
            :alt="item.imageAlt"
            width="768"
            height="512"
            loading="lazy"
            decoding="async"
          >
        </button>
      </div>
    </div>

    <GalleryLightbox
      :open="lightboxOpen"
      :images="lightboxImages"
      :alt="item.imageAlt"
      variant="overlay"
      @close="lightboxOpen = false"
    />
  </article>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-5));
  width: 100%;

  @include from-desktop {
    gap: rem(56);
  }
}

.header {
  @include fs-stack();
}

.date {
  @include fs-text-lg;
  color: var(--fs-color-gray);
}

.title {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
  overflow-wrap: break-word;
}

.layout {
  @include fs-stack(var(--fs-space-5));

  @include from-desktop {
    flex-direction: row;
    gap: var(--fs-space-3);
    align-items: flex-start;
    justify-content: space-between;
  }
}

.content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;

  @include from-desktop {
    flex-basis: rem(768);
    max-width: rem(768);
  }
}

.subtitle {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
}

.paragraphs {
  @include fs-stack();

  p {
    @include fs-copy;
  }
}

.body {
  @include fs-stack();

  p,
  li {
    @include fs-copy;
  }

  ul {
    @include fs-bullet-list;
  }

  ol {
    @include fs-stack(rem(12));
    margin: 0;
    padding-left: rem(20);
  }

  h2,
  h3 {
    margin: 0;
    @include fs-text-lg;
    font-weight: 700;
    color: var(--fs-color-black);
  }

  a {
    color: var(--fs-color-black);
  }
}

.media {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;

  @include from-desktop {
    position: sticky;
    top: var(--fs-space-4);
    flex-basis: rem(768);
    /* Ширина правой колонки и без текста: картинка стоит там же и того же размера. */
    max-width: min(rem(768), calc(50% - var(--fs-space-3) / 2));
    margin-left: auto;
  }
}

/* Скругление и обрезку держит сама кнопка: `overflow: clip` у предка срезал бы её focus-обводку. */
.hit {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: rem(32);
  background: transparent;
  overflow: clip;
  cursor: zoom-in;
  appearance: none;

  @include from-desktop {
    border-radius: rem(60);
  }

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.image {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 768 / 512;
  object-fit: cover;
  object-position: center;
}
</style>
