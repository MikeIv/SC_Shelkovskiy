<script setup lang="ts">
import type { ParkingTariff } from '#shared/types/parking'

const {
  title,
  description,
  notes,
  rulesLabel,
  rulesHref,
  imageSrc,
  imageAlt,
  tariffs,
} = defineProps<{
  title: string
  description: string
  notes: string
  rulesLabel: string
  rulesHref: string
  imageSrc: string
  imageAlt: string
  tariffs: ParkingTariff[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="parking-info-title">
    <div :class="$style.top">
      <div :class="$style.lead">
        <h1 id="parking-info-title" :class="$style.title">{{ title }}</h1>

        <div :class="$style.media">
          <img
            :class="$style.image"
            :src="imageSrc"
            :alt="imageAlt"
            width="636"
            height="500"
            decoding="async"
          >
        </div>

        <ul v-if="tariffs.length" :class="$style.tariffs">
          <li
            v-for="tariff in tariffs"
            :key="tariff.id"
            :class="$style.tariff"
          >
            <p :class="$style.tariffLabel">{{ tariff.label }}</p>
            <p :class="$style.tariffPrice">{{ tariff.price }}</p>
          </li>
        </ul>
      </div>

      <div :class="$style.article">
        <p v-if="description" :class="$style.desc">{{ description }}</p>
        <p v-if="notes" :class="$style.notes">{{ notes }}</p>

        <a
          v-if="rulesHref && rulesLabel"
          :class="$style.rules"
          :href="rulesHref"
        >
          <UIcon
            name="local:file-dock"
            :class="$style.rulesIcon"
            aria-hidden="true"
          />
          <span>{{ rulesLabel }}</span>
        </a>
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
}

.top {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-5);
  min-width: 0;

  @include from-desktop {
    display: grid;
    grid-template-columns: minmax(0, 1fr) rem(636);
    row-gap: rem(48);
    column-gap: rem(80);
    align-items: start;
  }

  @include from-wide {
    column-gap: rem(156);
  }
}

.lead {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;

  @include from-desktop {
    display: contents;
  }
}

.title {
  @include fs-h1;
  margin: 0;

  @include from-desktop {
    grid-row: 1;
    grid-column: 1;
  }
}

.media {
  width: 100%;
  height: rem(228);
  border-radius: rem(32);
  overflow: clip;

  @include from-desktop {
    grid-row: 1 / span 3;
    grid-column: 2;
    width: rem(636);
    height: auto;
    aspect-ratio: 636 / 500;
    border-radius: rem(60);
  }
}

.image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tariffs {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  margin: 0;
  padding: 0;
  list-style: none;

  @include from-tablet {
    flex-direction: row;
    gap: var(--fs-space-3);
  }

  @include from-desktop {
    grid-row: 2;
    grid-column: 1;
  }
}

.tariff {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: rem(12);
  justify-content: center;
  min-width: 0;
  padding: var(--fs-space-3);
  border-radius: rem(24);
  background-color: var(--fs-color-light);

  @include from-desktop {
    gap: var(--fs-space-3);
    border-radius: rem(32);
  }
}

.tariffLabel {
  margin: 0;
  @include fs-text;
}

.tariffPrice {
  margin: 0;
  @include fs-h2;
}

.article {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-4);
  min-width: 0;

  @include from-desktop {
    grid-row: 3;
    grid-column: 1;
    gap: rem(48);
  }
}

.desc {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;
}

.notes {
  margin: 0;
  @include fs-text-lg;
  white-space: pre-line;
  overflow-wrap: break-word;

  @include from-desktop {
    max-width: rem(653);
  }
}

.rules {
  display: inline-flex;
  gap: var(--fs-space-2);
  align-items: flex-start;
  align-self: flex-start;
  padding: var(--fs-space-3);
  border-radius: rem(24);
  color: var(--fs-color-black);
  text-decoration: none;
  background-color: var(--fs-color-light);
  transition: background-color 0.2s ease;
  @include fs-h4;

  @include from-desktop {
    align-items: center;
    border-radius: rem(32);
  }

  @media (hover: hover) {
    &:hover {
      background-color: var(--fs-color-light-hover);
    }
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.rulesIcon {
  flex-shrink: 0;
  width: rem(32);
  height: rem(32);
}
</style>
