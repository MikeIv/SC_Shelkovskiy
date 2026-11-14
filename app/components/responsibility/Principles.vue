<script setup lang="ts">
import type { PageFeatureItem } from '#shared/types/page'

const { title, description, items } = defineProps<{
  title: string
  description: string
  items: PageFeatureItem[]
}>()

/** Иконки дизайна: в CMS загрузка иконок пока пустая, порядок карточек сохраняем. */
const FALLBACK_ICONS = [
  '/images/responsibility/icon-access.svg',
  '/images/responsibility/icon-recycle.svg',
  '/images/responsibility/icon-leaf.svg',
  '/images/responsibility/icon-charity.svg',
]

const ITEMS_PER_ROW = 2

const rows = computed(() => {
  const result: PageFeatureItem[][] = []

  for (let index = 0; index < items.length; index += ITEMS_PER_ROW) {
    result.push(items.slice(index, index + ITEMS_PER_ROW))
  }

  return result
})

function iconSrc(item: PageFeatureItem, index: number): string {
  return item.image || FALLBACK_ICONS[index % FALLBACK_ICONS.length] || ''
}

/** Первая и последняя карточки светлые, между ними — бежевые: как в кадре. */
function tone(index: number): 'light' | 'beige' {
  return index === 0 || index === items.length - 1 ? 'light' : 'beige'
}
</script>

<template>
  <section :class="$style.root" aria-labelledby="responsibility-principles-title">
    <img
      :class="$style.pattern"
      src="/images/responsibility/principles-pattern.svg"
      alt=""
      width="597"
      height="596"
      aria-hidden="true"
      loading="lazy"
      decoding="async"
    >

    <div :class="$style.inner">
      <div :class="$style.head">
        <h2 v-if="title" id="responsibility-principles-title" :class="$style.title">
          {{ title }}
        </h2>
        <p v-if="description" :class="$style.lead">
          {{ description }}
        </p>
      </div>

      <div :class="$style.scroller">
        <div :class="$style.board">
          <div
            v-for="(row, rowIndex) in rows"
            :key="rowIndex"
            :class="$style.row"
          >
            <ResponsibilityPrincipleCard
              v-for="(item, itemIndex) in row"
              :key="`${item.title}-${rowIndex}-${itemIndex}`"
              :title="item.title"
              :description="item.text"
              :icon-src="iconSrc(item, rowIndex * ITEMS_PER_ROW + itemIndex)"
              :tone="tone(rowIndex * ITEMS_PER_ROW + itemIndex)"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  min-width: 0;
  overflow: clip;
}

.pattern {
  position: absolute;
  top: 0;
  left: 50%;
  width: rem(597);
  height: auto;
  pointer-events: none;
  transform: translate(-50%, -38%);

  @include from-tablet {
    width: rem(1018);
    transform: translate(-50%, -42%);
  }

  @include from-desktop {
    display: none;
  }
}

.inner {
  position: relative;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  padding-top: rem(100);
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

  @include from-tablet {
    padding-top: rem(134);
  }

  @include from-desktop {
    gap: var(--fs-space-5);
    padding-top: 0;
  }
}

.head {
  display: flex;
  flex-direction: column;
  gap: rem(12);

  @include from-desktop {
    gap: var(--fs-space-2);
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.lead {
  margin: 0;
  overflow-wrap: break-word;

  @include fs-text-lg;

  @include from-desktop {
    @include fs-text;
  }
}

.scroller {
  @include fs-carousel-viewport;

  /* Колонки листаются вместе, отдельных snap-точек нет. */
  overscroll-behavior-x: contain;
  scroll-snap-type: none;

  @include from-tablet {
    align-self: stretch;
    width: 100%;
    margin-right: 0;
    overflow-x: visible;
    padding-inline-end: 0;
  }
}

.board {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  width: max-content;

  @include from-tablet {
    width: 100%;
  }

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.row {
  display: flex;
  gap: var(--fs-space-2);

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}
</style>
