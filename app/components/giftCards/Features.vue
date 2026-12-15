<script setup lang="ts">
import type { GiftCardsFeature } from '#shared/types/giftCards'

const { title, imageSrc, imageAlt, items } = defineProps<{
  title: string
  imageSrc: string
  imageAlt: string
  items: GiftCardsFeature[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="gift-cards-features-title">
    <h2 id="gift-cards-features-title" :class="$style.title">{{ title }}</h2>

    <div :class="$style.body">
      <ul :class="$style.list">
        <li
          v-for="item in items"
          :key="item.id"
          :class="$style.item"
        >
          <h3 :class="$style.itemTitle">{{ item.title }}</h3>
          <p :class="$style.itemText">{{ item.text }}</p>
        </li>
      </ul>

      <div :class="$style.media">
        <img
          :class="$style.image"
          :src="imageSrc"
          :alt="imageAlt"
          width="900"
          height="600"
          loading="lazy"
          decoding="async"
        >
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-4));
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-5);
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.body {
  @include fs-stack(var(--fs-space-4));
  min-width: 0;

  @include from-desktop {
    display: grid;
    grid-template-columns: minmax(0, 753fr) minmax(0, 768fr);
    gap: var(--fs-space-5);
    align-items: start;
  }
}

.list {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  @include fs-stack();
  padding-block: var(--fs-space-3);
  border-bottom: rem(2) solid var(--fs-color-light);

  &:first-child {
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  @include from-desktop {
    gap: rem(12);
    padding-block: var(--fs-space-4);
  }
}

.itemTitle {
  @include fs-h3;
  margin: 0;
  overflow-wrap: break-word;
}

.itemText {
  margin: 0;
  @include fs-text-lg;
  @include fs-plain-text;
}

.media {
  min-width: 0;
  border-radius: var(--fs-radius-3xl);
  overflow: hidden;

  @include from-desktop {
    border-radius: var(--fs-radius-4xl);
  }
}

.image {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}
</style>
