<script setup lang="ts">
import type { PageSchemeLevel } from '#shared/types/page'

const { title, caption, levels } = defineProps<{
  title: string
  caption: string
  levels: PageSchemeLevel[]
}>()

/** Нижний уровень открыт по умолчанию — как в статичной секции до конструктора страниц. */
const activeIndex = ref(Math.max(levels.length - 1, 0))
const activeLevel = computed<PageSchemeLevel | null>(
  () => levels[activeIndex.value] ?? levels[0] ?? null,
)

const mapScrollRef = ref<HTMLElement | null>(null)

function centerMapScroll(): void {
  const el = mapScrollRef.value
  if (!el) {
    return
  }

  el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2)
  el.scrollTop = Math.max(0, (el.scrollHeight - el.clientHeight) / 2)
}

watch(activeIndex, () => {
  void nextTick(centerMapScroll)
})

onMounted(centerMapScroll)
</script>

<template>
  <section
    :class="$style.root"
    :aria-labelledby="title ? 'parking-scheme-title' : undefined"
  >
    <div v-if="title || caption" :class="$style.heading">
      <h2 v-if="title" id="parking-scheme-title" :class="$style.title">{{ title }}</h2>
      <p v-if="caption" :class="$style.caption">{{ caption }}</p>
    </div>

    <div v-if="activeLevel" :class="$style.mapWrap">
      <div
        ref="mapScrollRef"
        :class="$style.mapScroll"
        tabindex="0"
        role="region"
        aria-label="Схема парковки. Прокрутите, чтобы осмотреть"
      >
        <img
          :class="$style.map"
          :src="activeLevel.image"
          :alt="`Схема парковки, этаж ${activeLevel.label}`"
          width="1560"
          height="600"
          loading="lazy"
          decoding="async"
        >
      </div>

      <div
        v-if="levels.length > 1"
        :class="$style.levels"
        role="group"
        aria-label="Этажи парковки"
      >
        <button
          v-for="(level, index) in levels"
          :key="level.label"
          type="button"
          :class="$style.level"
          :aria-pressed="activeIndex === index"
          :data-active="activeIndex === index ? 'true' : undefined"
          @click="activeIndex = index"
        >
          {{ level.label }}
        </button>
      </div>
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
    gap: var(--fs-space-5);
  }
}

.heading {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  align-items: center;
  min-width: 0;
  text-align: center;
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.caption {
  max-width: rem(844);
  margin: 0;
  overflow-wrap: break-word;
  @include fs-text-lg;
}

.mapWrap {
  position: relative;
  width: 100%;
  min-width: 0;
  height: rem(500);
  border-radius: rem(32);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-desktop {
    height: auto;
    aspect-ratio: 1560 / 600;
    border-radius: rem(60);
  }
}

.mapScroll {
  width: 100%;
  height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @include from-desktop {
    overflow: visible;
  }
}

.map {
  display: block;
  width: auto;
  max-width: none;
  height: 100%;
  aspect-ratio: 1560 / 600;
  object-fit: contain;

  @include from-desktop {
    width: 100%;
    aspect-ratio: auto;
  }
}

.levels {
  position: absolute;
  top: 50%;
  right: 0;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: rem(4);
  transform: translateY(-50%);

  @include from-desktop {
    right: rem(16);
  }
}

.level {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: rem(2) solid var(--fs-color-white);
  border-radius: 50%;
  @include fs-text-md;
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);
  cursor: pointer;
  appearance: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;

  @include from-desktop {
    width: rem(58);
    height: rem(58);
  }

  &[data-active='true'] {
    color: var(--fs-color-white);
    background-color: var(--fs-color-black);
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}
</style>
