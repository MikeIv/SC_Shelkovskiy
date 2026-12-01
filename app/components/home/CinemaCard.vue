<script setup lang="ts">
withDefaults(
  defineProps<{
    id: string
    title: string
    genres: string
    posterSrc: string
    posterAlt: string
    ageRating?: string
  }>(),
  {
    ageRating: undefined,
  },
)
</script>

<template>
  <article :id="id" :class="$style.root">
    <div :class="$style.poster">
      <img
        :class="$style.posterImage"
        :src="posterSrc"
        :alt="posterAlt"
        width="372"
        height="560"
        loading="lazy"
        decoding="async"
      >

      <UiTag v-if="ageRating" :class="$style.ageTag" variant="other">
        {{ ageRating }}
      </UiTag>
    </div>

    <div :class="$style.copy">
      <h3 :class="$style.title">{{ title }}</h3>
      <p :class="$style.genres">{{ genres }}</p>
    </div>
  </article>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  width: 100%;

  @include from-desktop {
    gap: var(--fs-space-2);
    height: auto;
  }
}

.poster {
  position: relative;
  flex-shrink: 0;
  width: 100%;
  aspect-ratio: 372 / 560;
  border-radius: var(--fs-radius-2xl);
  overflow: clip;

  @include from-desktop {
    border-radius: var(--fs-radius-3xl);
  }
}

.posterImage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ageTag {
  position: absolute;
  top: var(--fs-space-2);
  left: var(--fs-space-2);
}

.copy {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-1);
}

.title {
  margin: 0;
  @include fs-h4;
  @include fs-line-clamp(2, $reserve-height: false);
  color: var(--fs-color-black);
}

.genres {
  margin: 0;
  @include fs-text-lg;
  @include fs-line-clamp(2, $reserve-height: false);
  color: var(--fs-color-black);
}
</style>
