<script setup lang="ts">
import type { ParkingTariff } from '#shared/types/parking'
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'

const {
  title,
  description,
  notes,
  rulesLabel,
  rulesHref,
  imageSrc,
  imageAlt,
  tariffs,
  breadcrumbs,
} = defineProps<{
  title: string
  description: string
  notes: string
  rulesLabel: string
  rulesHref: string
  imageSrc: string
  imageAlt: string
  tariffs: ParkingTariff[]
  breadcrumbs: UiBreadcrumbItem[]
}>()

/** Документ правил открывается в новой вкладке; ссылка на страницу правил — в текущей. */
const rulesIsDocument = computed(() => /^https?:\/\//i.test(rulesHref))
</script>

<template>
  <div :class="$style.root">
    <section :class="$style.banner" aria-labelledby="parking-info-title">
      <img
        :class="$style.image"
        :src="imageSrc"
        :alt="imageAlt"
        width="1280"
        height="854"
        fetchpriority="high"
      >
      <div :class="$style.dim" aria-hidden="true" />

      <div :class="$style.chrome">
        <UiBreadcrumbs :items="breadcrumbs" variant="light" />

        <div :class="$style.lower">
          <div :class="$style.intro">
            <h1 id="parking-info-title" :class="$style.title">{{ title }}</h1>
            <p v-if="description" :class="$style.desc">{{ description }}</p>
          </div>

          <ul
            v-if="tariffs.length"
            :class="$style.tariffsOnBanner"
          >
            <li
              v-for="tariff in tariffs"
              :key="tariff.id"
              :class="$style.tariff"
            >
              <p :class="$style.tariffLabel">{{ tariff.label }}</p>
              <p :class="$style.tariffPrice">{{ tariff.price }}</p>
            </li>
          </ul>

          <div
            v-if="(rulesHref && rulesLabel) || notes"
            :class="$style.foot"
          >
            <a
              v-if="rulesHref && rulesLabel"
              :class="$style.rules"
              :href="rulesHref"
              :target="rulesIsDocument ? '_blank' : undefined"
              :rel="rulesIsDocument ? 'noopener noreferrer' : undefined"
            >
              <UIcon
                name="local:file-dock"
                :class="$style.rulesIcon"
                aria-hidden="true"
              />
              <span>{{ rulesLabel }}</span>
            </a>

            <p v-if="notes" :class="$style.notesOnBanner">{{ notes }}</p>
          </div>
        </div>
      </div>
    </section>

    <div
      v-if="tariffs.length || notes"
      :class="$style.body"
    >
      <ul
        v-if="tariffs.length"
        :class="$style.tariffsBelow"
      >
        <li
          v-for="tariff in tariffs"
          :key="tariff.id"
          :class="$style.tariff"
        >
          <p :class="$style.tariffLabel">{{ tariff.label }}</p>
          <p :class="$style.tariffPrice">{{ tariff.price }}</p>
        </li>
      </ul>

      <p v-if="notes" :class="$style.notes">{{ notes }}</p>
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-5);
  min-width: 0;

  @include from-desktop {
    gap: 0;
  }
}

.banner {
  position: relative;
  display: flex;
  flex-direction: column;
  @include fs-banner-height($desktop: 900, $mobile: 750);
  color: var(--fs-color-white);
  background-color: var(--fs-color-black);
  overflow: clip;
  border-end-start-radius: var(--fs-radius-3xl);
  border-end-end-radius: var(--fs-radius-3xl);

  @include from-desktop {
    border-end-start-radius: var(--fs-radius-4xl);
    border-end-end-radius: var(--fs-radius-4xl);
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

.dim {
  position: absolute;
  inset: 0;
  background-color: rgb(0 0 0 / 40%);
  pointer-events: none;

  @include from-desktop {
    background-color: rgb(0 0 0 / 60%);
  }
}

.chrome {
  position: relative;
  z-index: z('default');
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(var(--fs-header-height) + var(--fs-space-3))
    var(--fs-grid-margin) var(--fs-space-4);

  @include from-desktop {
    justify-content: flex-start;
    padding-top: rem(203);
    padding-bottom: rem(100);
    padding-inline: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
  }
}

.lower {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  min-width: 0;

  @include from-desktop {
    gap: rem(48);
    max-width: rem(1335);
    margin-top: rem(116);
  }
}

.intro {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  min-width: 0;

  @include from-desktop {
    gap: rem(16);
    max-width: rem(1021);
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;

  @include from-desktop {
    @include fs-text;
  }
}

.foot {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  align-items: flex-start;
  min-width: 0;

  @include from-desktop {
    flex-direction: row;
    gap: rem(48);
    align-items: flex-start;
  }
}

.rules {
  display: inline-flex;
  gap: var(--fs-space-2);
  align-items: flex-start;
  align-self: flex-start;
  padding: var(--fs-space-2);
  border: rem(1) solid var(--fs-color-white);
  border-radius: rem(24);
  color: var(--fs-color-white);
  text-decoration: none;
  background-color: transparent;
  transition: background-color 0.2s ease;
  @include fs-h4;

  @include from-desktop {
    flex-shrink: 0;
    gap: rem(16);
    align-items: center;
    padding: rem(24);
    border-radius: rem(32);
    @include fs-h4;
  }

  @media (hover: hover) {
    &:hover {
      background-color: rgb(255 255 255 / 12%);
    }
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-white);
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

.notesOnBanner {
  display: none;
  margin: 0;

  @include from-desktop {
    display: block;
    align-self: center;
    @include fs-text-sm;
    white-space: pre-line;
    overflow-wrap: break-word;
  }
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-5);
  min-width: 0;
  padding-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

  @include from-desktop {
    display: none;
  }
}

.tariffsOnBanner,
.tariffsBelow {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tariffsBelow {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);

  @include from-tablet {
    flex-direction: row;
    gap: var(--fs-space-3);
  }

  @include from-desktop {
    display: none;
  }
}

.tariffsOnBanner {
  display: none;

  @include from-desktop {
    display: flex;
    flex-direction: row;
    gap: rem(24);
    width: fit-content;
    max-width: none;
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
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);

  @include from-desktop {
    flex: 0 0 rem(375);
    gap: rem(24);
    width: rem(375);
    padding: rem(24);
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

.tariffsOnBanner .tariffLabel {
  @include from-desktop {
    @include fs-type(var(--fs-font-sans), rem(20), 400, 1.25);
  }
}

.tariffsOnBanner .tariffPrice {
  @include from-desktop {
    @include fs-type(var(--fs-font-display), rem(40), 400, 1);
  }
}

.notes {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
  white-space: pre-line;
  overflow-wrap: break-word;
}
</style>