<script setup lang="ts">
import type { PageAwardsBlock } from '#shared/types/page'
import { getAwardsDetailPath } from '#shared/utils/awardsPath'

/** Заголовок секции, если в CMS он не заполнен. */
const fallbackTitle = 'Награды и социальные активности'

const { awards } = defineProps<{
  /** Блок `awards` страницы: последние награды приходят вместе со страницей. */
  awards: PageAwardsBlock
}>()

const title = computed(() => awards.title || fallbackTitle)
const items = computed(() => awards.items)

const {
  viewportRef,
  trackRef,
  canScrollPrev,
  canScrollNext,
  isDesktop,
  showNav,
  scrollByCard,
} = useScrollCarousel()
</script>

<template>
  <section :class="$style.root" aria-labelledby="responsibility-activities-title">
    <div :class="$style.inner">
      <div :class="$style.head">
        <h2 id="responsibility-activities-title" :class="$style.title">
          {{ title }}
        </h2>

        <div v-if="showNav" :class="$style.nav">
          <UiButtonArrow
            direction="left"
            :disabled="!canScrollPrev"
            @click="scrollByCard(-1)"
          >
            Предыдущие награды
          </UiButtonArrow>
          <UiButtonArrow
            direction="right"
            :disabled="!canScrollNext"
            @click="scrollByCard(1)"
          >
            Следующие награды
          </UiButtonArrow>
        </div>
      </div>

      <div
        v-if="items.length"
        ref="viewportRef"
        :class="$style.viewport"
        :aria-roledescription="isDesktop ? 'carousel' : undefined"
        aria-label="Награды и социальные активности"
      >
        <ul ref="trackRef" :class="$style.track">
          <li
            v-for="item in items"
            :key="item.id"
            :class="$style.slide"
          >
            <NuxtLink
              :to="getAwardsDetailPath(item.id)"
              :class="$style.card"
            >
              <div :class="$style.pattern" aria-hidden="true">
                <img
                  :class="$style.patternImage"
                  src="/images/responsibility/activity-pattern.svg"
                  alt=""
                  width="651"
                  height="649"
                  loading="lazy"
                  decoding="async"
                >
                <div :class="$style.patternFade" />
              </div>

              <div :class="$style.body">
                <time
                  v-if="item.date"
                  :class="$style.date"
                  :datetime="item.dateIso"
                >{{ item.date }}</time>
                <p :class="$style.cardTitle">{{ item.title }}</p>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <UiButton to="/awards">Смотреть все</UiButton>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  overflow-x: clip;
}

.inner {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  align-items: flex-start;
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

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
  @include fs-h1;
  min-width: 0;
  margin: 0;
  overflow-wrap: break-word;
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
  width: 100%;
  min-width: 0;

  @include from-desktop {
    @include fs-carousel-viewport;
  }
}

.track {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;

  @include from-desktop {
    flex-direction: row;
  }
}

.slide {
  display: flex;
  min-width: 0;

  /* Ниже desktop секция — превью из трёх карточек, полный список на /awards. */
  &:nth-child(n + 4) {
    display: none;

    @include from-desktop {
      display: flex;
    }
  }

  @include from-desktop {
    /* Две карточки в ряд, как в кадре: половина контента, но не шире 768. */
    flex: 0 0 min(calc(50% - #{rem(12)}), #{rem(768)});
    scroll-snap-align: start;
  }
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: var(--fs-space-2);
  border-radius: var(--fs-radius-2xl);
  color: inherit;
  text-decoration: none;
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-desktop {
    height: rem(260);
    padding: var(--fs-space-4);
    border-radius: rem(32);
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.pattern {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.patternImage {
  position: absolute;
  right: rem(-298);
  bottom: rem(-321);
  width: rem(651);
  max-width: none;
  height: auto;

  @include from-desktop {
    right: rem(-599);
    bottom: rem(-608);
    width: rem(1220);
  }
}

.patternFade {
  position: absolute;
  right: 0;
  bottom: rem(-38);
  width: rem(343);
  height: rem(260);
  background-image: linear-gradient(
    116deg,
    var(--fs-color-light) 15%,
    rgb(243 242 237 / 0%) 87%
  );

  /** На desktop орнамент крупнее — затемнение на всю карточку, как на /awards. */
  @include from-desktop {
    inset: 0;
    width: auto;
    height: auto;
    background-image: linear-gradient(
      138deg,
      var(--fs-color-light) 15%,
      rgb(243 242 237 / 0%) 87%
    );
  }
}

.body {
  position: relative;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-1);
  width: 100%;
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-2);
  }
}

.date {
  @include fs-text-md;
  color: var(--fs-color-gray);
  white-space: nowrap;
}

.cardTitle {
  @include fs-h4;
  margin: 0;
  overflow-wrap: break-word;

  /** Карточка фиксированной высоты: длинный заголовок обрезаем многоточием. */
  @include from-desktop {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 5;
    line-clamp: 5;
  }
}
</style>
