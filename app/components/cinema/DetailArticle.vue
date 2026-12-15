<script setup lang="ts">
import type { CinemaFilmDetail } from '#shared/types/cinemaDetail'

const props = defineProps<{
  item: CinemaFilmDetail
}>()

const metaItems = computed(() => {
  const rows = [
    { label: 'Длительность', value: props.item.duration },
    { label: 'Страна', value: props.item.country },
    { label: 'Режиссер', value: props.item.director },
    { label: 'Ограничение', value: props.item.ageRating },
  ]

  return rows.filter((row) => row.value)
})
</script>

<template>
  <article :class="$style.root">
    <header :class="$style.header">
      <h1 :class="$style.title">{{ item.title }}</h1>
      <p :class="$style.genres">{{ item.genres }}</p>
    </header>

    <div :class="$style.poster">
      <img
        :class="$style.posterImage"
        :src="item.posterSrc"
        :alt="item.posterAlt"
        width="343"
        height="487"
        loading="lazy"
        decoding="async"
      >
    </div>

    <div :class="$style.copy">
      <div :class="$style.info">
        <NuxtLink :class="$style.mapCard" :to="item.venue.mapUrl">
          <div :class="$style.logo">
            <img
              :class="$style.logoImage"
              :src="item.venue.logoSrc"
              :alt="item.venue.logoAlt"
              width="100"
              height="100"
              loading="lazy"
              decoding="async"
            >
          </div>

          <div :class="$style.mapInfo">
            <UiTag variant="other">{{ item.venue.floor }}</UiTag>
            <UiIconLink icon="local:map">Смотреть на схеме</UiIconLink>
          </div>
        </NuxtLink>

        <div
          v-if="item.venue.phone || item.venue.hours || item.venue.website"
          :class="$style.contacts"
        >
          <div v-if="item.venue.phone" :class="$style.contact">
            <span :class="$style.contactLabel">
              <UIcon name="local:phone" :class="$style.contactIcon" aria-hidden="true" />
              Телефон
            </span>
            <a
              v-if="item.venue.phoneHref"
              :class="$style.contactValue"
              :href="item.venue.phoneHref"
            >
              {{ item.venue.phone }}
            </a>
            <span v-else :class="$style.contactValue">{{ item.venue.phone }}</span>
          </div>

          <div v-if="item.venue.hours" :class="$style.contact">
            <span :class="$style.contactLabel">
              <UIcon name="local:time" :class="$style.contactIcon" aria-hidden="true" />
              Время работы
            </span>
            <span :class="$style.contactValue">{{ item.venue.hours }}</span>
          </div>

          <div v-if="item.venue.website && item.venue.websiteHref" :class="$style.contact">
            <span :class="$style.contactLabel">
              <UIcon name="local:globe" :class="$style.contactIcon" aria-hidden="true" />
              Сайт
            </span>
            <a
              :class="$style.contactValue"
              :href="item.venue.websiteHref"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ item.venue.website }}
            </a>
          </div>
        </div>
      </div>

      <div :class="$style.body">
        <p v-if="item.description" :class="$style.description">{{ item.description }}</p>

        <div v-if="metaItems.length || item.cast" :class="$style.metaBlock">
          <dl v-if="metaItems.length" :class="$style.metaGrid">
            <template v-for="row in metaItems" :key="row.label">
              <div :class="$style.metaItem">
                <dt :class="$style.metaLabel">{{ row.label }}</dt>
                <dd :class="$style.metaValue">{{ row.value }}</dd>
              </div>
            </template>
          </dl>

          <div v-if="item.cast" :class="$style.cast">
            <p :class="$style.metaLabel">Актерский состав</p>
            <p :class="$style.castValue">{{ item.cast }}</p>
          </div>
        </div>

        <CinemaDetailSchedule v-if="item.schedule.length" :days="item.schedule" />
      </div>
    </div>
  </article>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-4);
  width: 100%;

  @include from-tablet {
    display: grid;
    grid-template-columns: minmax(0, 1fr) rem(280);
    row-gap: var(--fs-space-4);
    column-gap: var(--fs-space-3);
    align-items: start;
    justify-content: space-between;
  }

  @include from-desktop {
    grid-template-columns: minmax(0, rem(768)) minmax(0, rem(503));
    row-gap: var(--fs-space-6);
  }
}

.copy {
  display: contents;

  @include from-tablet {
    display: flex;
    flex-direction: column;
    grid-row: 2;
    grid-column: 1;
    gap: var(--fs-space-4);
    min-width: 0;
  }

  @include from-desktop {
    gap: var(--fs-space-6);
  }
}

.header {
  @include fs-stack(var(--fs-space-2));
  min-width: 0;

  @include from-tablet {
    grid-row: 1;
    grid-column: 1;
  }
}

.title {
  margin: 0;
  @include fs-h1;
  color: var(--fs-color-black);
}

.genres {
  margin: 0;
  @include fs-copy(var(--fs-color-gray));
}

.info {
  @include fs-stack(var(--fs-space-3));
  align-items: flex-start;
  order: 3;
  min-width: 0;

  @include from-tablet {
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--fs-space-5);
    align-items: center;
    order: unset;
  }
}

.mapCard {
  display: flex;
  gap: var(--fs-space-2);
  align-items: center;
  width: 100%;
  max-width: 100%;
  padding: var(--fs-space-2) var(--fs-space-3) var(--fs-space-2) var(--fs-space-2);
  border-radius: var(--fs-radius-2xl);
  color: inherit;
  text-decoration: none;
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-tablet {
    width: auto;
  }

  @include from-desktop {
    border-radius: var(--fs-radius-3xl);
  }

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.logo {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(80);
  height: rem(80);
  border-radius: var(--fs-radius-xl);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-desktop {
    width: rem(100);
    height: rem(100);
  }
}

.logoImage {
  display: block;
  width: rem(68);
  height: rem(68);
  object-fit: contain;
  object-position: center;

  @include from-desktop {
    width: rem(72);
    height: rem(72);
  }
}

.mapInfo {
  @include fs-stack(rem(12));
  align-items: flex-start;
}

.contacts {
  @include fs-stack(var(--fs-space-3));
  align-items: flex-start;
  justify-content: center;
}

.contact {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-1);
  align-items: center;
}

.contactLabel {
  display: inline-flex;
  gap: rem(4);
  align-items: center;
  @include fs-text-lg;
  color: var(--fs-color-gray);
}

.contactIcon {
  flex-shrink: 0;
  width: rem(24);
  height: rem(24);
  color: inherit;
}

.contactValue {
  @include fs-text-lg;
  color: var(--fs-color-black);
  text-decoration: none;
  overflow-wrap: anywhere;

  &[href]:hover {
    text-decoration: underline;
  }

  &[href]:focus-visible {
    @include fs-focus-outline;
  }
}

.description {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.metaBlock {
  @include fs-stack(var(--fs-space-3));
}

.metaGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--fs-space-2) var(--fs-space-1);
  margin: 0;

  @include from-tablet {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--fs-space-3);
  }
}

.body {
  @include fs-stack(var(--fs-space-5));
  order: 4;
  min-width: 0;

  @include from-tablet {
    order: unset;
  }

  @include from-desktop {
    gap: var(--fs-space-6);
  }
}

.metaItem {
  @include fs-stack(var(--fs-space-1));
  margin: 0;
}

.metaLabel {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-gray);
}

.metaValue {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.cast {
  @include fs-stack(var(--fs-space-1));
}

.castValue {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.poster {
  order: 2;
  width: 100%;
  min-width: 0;
  max-width: rem(503);
  margin-inline: auto;

  @include from-tablet {
    position: sticky;
    top: calc(var(--fs-header-pinned-height) + var(--fs-space-2));
    grid-row: 2;
    grid-column: 2;
    align-self: start;
    justify-self: end;
    order: unset;
    width: rem(280);
    max-width: none;
    margin-inline: 0;
  }

  @include from-desktop {
    width: 100%;
  }
}

.posterImage {
  display: block;
  width: 100%;
  aspect-ratio: 343 / 487;
  border-radius: var(--fs-radius-2xl);
  object-fit: cover;

  @include from-desktop {
    aspect-ratio: 503 / 714;
    border-radius: var(--fs-radius-3xl);
  }
}
</style>