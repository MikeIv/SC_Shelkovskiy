<script setup lang="ts">
import type { EventAfishaItem } from '#shared/types/events'
import { getEventDetailPath } from '#shared/utils/eventsPath'

const props = defineProps<{
  item: EventAfishaItem
}>()

const linkTarget = computed(() => props.item.to ?? getEventDetailPath(props.item.id))

/** Картинки API (`/storage/…` стенда) идут через ipx: прямой запрос к хранилищу без Basic не отдаётся. */
const mediaSrc = useMediaSrc()
const cardImage = computed(() => mediaSrc(props.item.imageSrc, 960))
</script>

<template>
  <NuxtLink
    :to="linkTarget"
    :class="$style.root"
  >
    <div :class="[$style.dates, !item.dateStart && $style.datesEmpty]">
      <template v-if="item.dateStart">
        <p :class="$style.date">
          <span :class="$style.day">{{ item.dateStart.day }}</span>
          <span :class="$style.month">{{ item.dateStart.month }}</span>
        </p>
        <template v-if="item.dateEnd">
          <span :class="$style.dash">—</span>
          <p :class="$style.date">
            <span :class="$style.day">{{ item.dateEnd.day }}</span>
            <span :class="$style.month">{{ item.dateEnd.month }}</span>
          </p>
        </template>
      </template>
    </div>

    <div :class="$style.media">
      <img
        v-if="cardImage"
        :class="$style.image"
        :src="cardImage"
        :alt="item.imageAlt"
        width="504"
        height="334"
        loading="lazy"
        decoding="async"
      >
      <div v-else :class="$style.imagePlaceholder" aria-hidden="true">
        <UiLogo :class="$style.imageFallback" />
      </div>
    </div>

    <div :class="$style.body">
      <UiTag variant="afisha">{{ item.tagLabel }}</UiTag>

      <div :class="$style.copy">
        <h2 :class="$style.title">{{ item.title }}</h2>
        <p :class="$style.description">{{ item.description }}</p>
      </div>
    </div>
  </NuxtLink>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack();
  align-items: flex-start;
  width: 100%;
  color: inherit;
  text-decoration: none;

  @include from-tablet {
    flex-direction: row;
    align-items: center;
  }

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.dates {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: flex-start;
  justify-content: center;

  @include from-tablet {
    width: rem(146);
  }

  @include from-desktop {
    width: rem(240);
  }
}

/**
 * Без даты (подборки, многодневные) колонка пустая, но место держит: с планшета карточка
 * идёт в строку, и картинка иначе уезжает влево от соседних. На мобильном скрыта.
 */
.datesEmpty {
  display: none;

  @include from-tablet {
    display: flex;
  }
}

.date {
  display: flex;
  gap: var(--fs-space-1);
  align-items: baseline;
  margin: 0;
  color: var(--fs-color-black);
  white-space: nowrap;
}

.day {
  @include fs-h2;
}

.month {
  @include fs-h3;
}

.dash {
  display: flex;
  align-items: center;
  justify-content: center;
  width: rem(32);
  @include fs-h3;
  color: var(--fs-color-black);

  @include from-desktop {
    width: rem(58);
  }
}

.media {
  flex-shrink: 0;
  width: 100%;
  height: rem(228);
  border-radius: rem(24);
  overflow: clip;

  @include from-tablet {
    flex: 1 0 0;
    width: auto;
    min-width: 0;
    height: rem(180);
  }

  @include from-desktop {
    flex: 0 0 rem(504);
    width: rem(504);
    height: rem(334);
    border-radius: rem(32);
  }
}

.image {
  @include fs-media-cover;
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
  @include fs-stack();
  align-items: flex-start;
  width: 100%;
  min-width: 0;

  @include from-tablet {
    flex: 1 0 0;
  }
}

.copy {
  @include fs-stack(var(--fs-space-1));
  width: 100%;
  min-width: 0;
}

.title {
  display: -webkit-box;
  margin: 0;
  color: var(--fs-color-black);
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  @include fs-h3;
}

.description {
  @include fs-copy(var(--fs-color-gray));
}

@include from-desktop {
  .image {
    transition: transform 0.45s ease;
  }

  @media (hover: hover) {
    .root:hover .image {
      transform: scale(1.12);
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
