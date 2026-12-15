<script setup lang="ts">
import type { AboutFeature } from '#shared/types/about'

const { feature } = defineProps<{
  feature: AboutFeature
}>()
</script>

<template>
  <article :class="$style.root">
    <div :class="$style.media">
      <img
        :class="$style.image"
        :src="feature.imageSrc"
        :alt="feature.imageAlt"
        width="382"
        height="380"
        loading="lazy"
        decoding="async"
      >
    </div>

    <div :class="$style.body">
      <div :class="$style.copy">
        <h3 :class="$style.title">{{ feature.title }}</h3>
        <p :class="$style.desc">{{ feature.description }}</p>
      </div>

      <ul v-if="feature.stats?.length" :class="$style.stats">
        <li
          v-for="stat in feature.stats"
          :key="`${feature.id}-${stat.label}`"
          :class="$style.stat"
        >
          <span :class="$style.statValue">{{ stat.value }}</span>
          <span :class="$style.statLabel">{{ stat.label }}</span>
        </li>
      </ul>
    </div>
  </article>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-1));
  width: 100%;
  height: 100%;
  min-height: rem(560);
  padding: var(--fs-space-2);
  border-radius: var(--fs-radius-2xl);
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-desktop {
    flex-direction: row;
    gap: var(--fs-space-3);
    align-items: stretch;
    height: auto;
    min-height: 0;
    padding: var(--fs-space-3);
    border-radius: var(--fs-radius-4xl);
  }
}

.media {
  position: relative;
  flex-shrink: 0;
  width: 100%;
  height: rem(286);
  border-radius: var(--fs-radius-2xl);
  overflow: clip;

  @include from-desktop {
    flex: 0 0 44%;
    width: auto;
    min-width: 0;
    height: auto;
    aspect-ratio: 382 / 380;
    border-radius: var(--fs-radius-3xl);
  }
}

.image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fs-space-3);
  justify-content: space-between;
  min-width: 0;
  padding-block: var(--fs-space-1);

  @include from-desktop {
    gap: 0;
    padding-block: var(--fs-space-2);
  }
}

.copy {
  @include fs-stack();
}

.title {
  @include fs-h2;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  margin: 0;
  @include fs-text-lg;
  @include fs-plain-text;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-2) var(--fs-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.stat {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.statValue {
  @include fs-h3;
}

.statLabel {
  @include fs-text-lg;
}
</style>
