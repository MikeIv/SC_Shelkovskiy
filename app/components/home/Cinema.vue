<script setup lang="ts">
import type { HomeCinemaFilm } from '#shared/types/home'

const {
  items,
  isDemo = false,
  pending = false,
} = defineProps<{
  items: HomeCinemaFilm[]
  /** API не ответил и раздел подставлен из мока — карточки не выводим. */
  isDemo?: boolean
  /** Запрос ещё идёт: место ленты занимает скелетон. */
  pending?: boolean
}>()

const {
  viewportRef,
  trackRef,
  canScrollPrev,
  canScrollNext,
  showNav,
  scrollByCard,
} = useScrollCarousel()

/** Сколько карточек-скелетонов держит место ленты до ответа API. */
const SKELETON_CARDS = 4

/**
 * Данные раздела — только ответ API: моки и пустой прокат данными не считаем.
 * Виджет Афиши на главной больше не подставляем — вместо него скелетон и сообщение.
 */
const hasData = computed(() => !isDemo && items.length > 0)
const loading = computed(() => pending && !hasData.value)
const unavailable = computed(() => !hasData.value && !loading.value)
</script>

<template>
  <section
    :class="$style.root"
    aria-labelledby="home-cinema-title"
    :aria-busy="loading || undefined"
  >
    <div :class="$style.inner">
      <div :class="$style.head">
        <h2 id="home-cinema-title" :class="$style.title">Кино</h2>

        <div v-if="hasData && showNav" :class="$style.nav">
          <UiButtonArrow
            direction="left"
            :disabled="!canScrollPrev"
            @click="scrollByCard(-1)"
          >
            Предыдущие фильмы
          </UiButtonArrow>
          <UiButtonArrow
            direction="right"
            :disabled="!canScrollNext"
            @click="scrollByCard(1)"
          >
            Следующие фильмы
          </UiButtonArrow>
        </div>
      </div>

      <div v-if="loading" :class="$style.viewport" aria-hidden="true">
        <div :class="$style.track">
          <div
            v-for="card in SKELETON_CARDS"
            :key="card"
            :class="[$style.slide, $style.skeleton]"
          >
            <span :class="[$style.bone, $style.skeletonPoster]" />
            <span :class="[$style.bone, $style.skeletonTitle]" />
            <span :class="[$style.bone, $style.skeletonGenres]" />
          </div>
        </div>
      </div>

      <p v-else-if="unavailable" :class="$style.empty" role="status">
        Информация временно недоступна
      </p>

      <div
        v-else
        ref="viewportRef"
        :class="$style.viewport"
        aria-roledescription="carousel"
        aria-label="Кино"
      >
        <ul ref="trackRef" :class="$style.track">
          <li
            v-for="item in items"
            :key="item.id"
            :class="$style.slide"
          >
            <HomeCinemaCard
              :id="item.id"
              :title="item.title"
              :genres="item.genres"
              :poster-src="item.posterSrc"
              :poster-alt="item.posterAlt"
              :age-rating="item.ageRating"
            />
          </li>
        </ul>
      </div>

      <UiButton v-if="hasData" to="/cinema">Смотреть все</UiButton>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  /* Гасит горизонтальный скролл `fs-carousel-viewport`. */
  overflow-x: clip;
}

.inner {
  @include fs-stack(var(--fs-space-3));
  align-items: flex-start;
  max-width: var(--fs-grid-content-max);
  margin-inline: auto;
  padding-inline: var(--fs-grid-margin);

  @include from-tablet {
    align-items: center;
  }

  @include from-desktop {
    gap: var(--fs-space-5);
  }
}

.head {
  display: flex;
  gap: var(--fs-space-3);
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.title {
  margin: 0;
  @include fs-h1;
  color: var(--fs-color-black);
}

.nav {
  display: none;
  flex-shrink: 0;
  gap: var(--fs-space-4);
  align-items: center;

  @include from-desktop {
    display: flex;
  }
}

.viewport {
  @include fs-carousel-viewport;
  @include fs-carousel-visible-count(4);
}

.track {
  display: flex;
  gap: var(--fs-space-3);
  width: max-content;
  margin: 0;
  padding: 0;
  list-style: none;
}

.slide {
  display: flex;
  flex: 0 0 rem(320);
  scroll-snap-align: start;

  @include fs-carousel-slide-desktop;
}

.empty {
  @include fs-copy(var(--fs-color-gray));
}

.skeleton {
  flex-direction: column;
  gap: var(--fs-space-2);
}

.bone {
  display: block;
  border-radius: var(--fs-radius-md);
  background-color: var(--fs-color-light);
  animation: skeleton-pulse 1.6s ease-in-out infinite;
}

.skeletonPoster {
  width: 100%;
  aspect-ratio: 372 / 560;
  border-radius: var(--fs-radius-2xl);

  @include from-desktop {
    border-radius: var(--fs-radius-3xl);
  }
}

.skeletonTitle {
  width: 80%;
  height: rem(24);
}

.skeletonGenres {
  width: 55%;
  height: rem(16);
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

@media (prefers-reduced-motion: reduce) {
  .bone {
    animation: none;
  }
}
</style>
