<script setup lang="ts">
import type { PageTabPointItem } from '#shared/types/page'
import { resolveAlt } from '#shared/utils/resolveAlt'

const { title, items } = defineProps<{
  title: string
  items: PageTabPointItem[]
}>()

/** Фото из макета: подставляется, пока у вкладки нет картинки в CMS. */
const staticImage = {
  src: '/images/responsibility/initiative-entrance.jpg',
  alt: 'Стеклянный вход в торговый центр: двери, пандус и тактильная плитка',
} as const

const requestedIndex = ref(0)

/** Подсветка не остаётся на несуществующей вкладке, если набор изменился. */
const activeIndex = computed(() => (items[requestedIndex.value] ? requestedIndex.value : 0))
const active = computed(() => items[activeIndex.value])

const image = computed(() => {
  const item = active.value
  if (item?.image) return { src: item.image, alt: resolveAlt(item.title) }

  return staticImage
})

function tabId(index: number): string {
  return `responsibility-initiative-tab-${index}`
}
</script>

<template>
  <section :class="$style.root" aria-labelledby="responsibility-initiatives-title">
    <h2
      v-if="title"
      id="responsibility-initiatives-title"
      :class="$style.title"
    >
      {{ title }}
    </h2>

    <div
      :class="$style.tabs"
      role="tablist"
      :aria-label="title || 'Социальные инициативы'"
    >
      <UiTab
        v-for="(item, index) in items"
        :id="tabId(index)"
        :key="tabId(index)"
        role="tab"
        :selected="index === activeIndex"
        :aria-selected="index === activeIndex"
        aria-controls="responsibility-initiative-panel"
        @click="requestedIndex = index"
      >
        {{ item.title }}
      </UiTab>
    </div>

    <div
      v-if="active"
      id="responsibility-initiative-panel"
      :class="$style.card"
      role="tabpanel"
      :aria-labelledby="tabId(activeIndex)"
    >
      <div :class="$style.copy">
        <h3 :class="$style.cardTitle">
          {{ active.title }}
        </h3>

        <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
        <div v-if="active.html" :class="$style.html" v-html="active.html" />

        <ul v-if="active.points.length" :class="$style.points">
          <li
            v-for="(point, index) in active.points"
            :key="`${active.title}-${index}`"
            :class="$style.point"
          >
            <span :class="$style.bullet" aria-hidden="true" />
            <p :class="$style.pointText">
              {{ point }}
            </p>
          </li>
        </ul>
      </div>

      <div :class="$style.media">
        <img
          :class="$style.image"
          :src="image.src"
          :alt="image.alt"
          width="668"
          height="500"
          loading="lazy"
          decoding="async"
        >
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-4);
  min-width: 0;
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.tabs {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  > * {
    flex-shrink: 0;
  }
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-1);
  min-width: 0;
  padding: var(--fs-space-2);
  border-radius: var(--fs-radius-2xl);
  background-color: var(--fs-color-light);

  @include from-desktop {
    flex-direction: row;
    gap: rem(56);
    align-items: flex-start;
    justify-content: space-between;
    padding: rem(56);
    border-radius: var(--fs-radius-4xl);
  }
}

.copy {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  min-width: 0;
  padding: var(--fs-space-1);

  @include from-desktop {
    flex: 0 1 rem(635);
    gap: var(--fs-space-3);
    max-width: rem(635);
    padding: 0;
  }
}

.cardTitle {
  @include fs-h2;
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

  a {
    color: inherit;
  }
}

.points {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.point {
  display: flex;
  gap: rem(8);
  align-items: baseline;
}

.bullet {
  flex-shrink: 0;
  width: rem(8);
  height: rem(8);
  border-radius: 50%;
  background-color: var(--fs-color-beige);
  transform: translateY(rem(-2));
}

.pointText {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;
}

.media {
  position: relative;
  order: -1;
  height: rem(240);
  border-radius: var(--fs-radius-2xl);
  overflow: hidden;

  @include from-tablet {
    height: rem(286);
  }

  @include from-desktop {
    flex: 0 1 rem(645);
    order: 0;
    width: rem(645);
    height: auto;
    aspect-ratio: 645 / 484;
    border-radius: var(--fs-radius-4xl);
  }
}

.image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
</style>
