<script setup lang="ts">
import { cinemaFilmPath } from '#shared/utils/cinemaFilmPath'

defineProps<{
  id: string
  title: string
  genres: string
  posterSrc: string
  posterAlt: string
  ageRating?: string
}>()
</script>

<template>
  <NuxtLink
    :to="cinemaFilmPath(id)"
    :class="$style.root"
    :aria-label="`Фильм «${title}»`"
  >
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
  </NuxtLink>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(rem(12));
  width: 100%;
  color: inherit;
  text-decoration: none;

  @include from-desktop {
    gap: var(--fs-space-2);
    height: auto;
  }

  &:focus-visible {
    @include fs-focus-outline;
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
  @include fs-stack(var(--fs-space-1));
}

.title {
  margin: 0;
  @include fs-h4;
  @include fs-line-clamp(2, $reserve-height: false);
  color: var(--fs-color-black);
  /* Название не должно разрываться так, чтобы во второй строке оставалось одно
     короткое слово («Часть» / «1»): balance уравнивает длину строк. */
  text-wrap: balance;
}

.genres {
  margin: 0;
  @include fs-text-lg;
  @include fs-line-clamp(2, $reserve-height: false);
  color: var(--fs-color-black);
}
</style>
