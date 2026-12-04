<script setup lang="ts">
import type { HomeCinemaFilm } from '#shared/types/home'

/** Сетка проката выбранного дня: карточка фильма та же, что в ленте главной. */
defineProps<{
  items: HomeCinemaFilm[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="cinema-films-title">
    <h2 id="cinema-films-title" :class="$style.title">Фильмы в прокате</h2>

    <ul v-if="items.length" :class="$style.list">
      <li v-for="item in items" :key="item.id" :class="$style.item">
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

    <p v-else :class="$style.empty">
      Расписание сеансов появится позже.
    </p>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  width: 100%;
}

.title {
  @include fs-visually-hidden;
}

.list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: var(--fs-space-2);
  column-gap: var(--fs-space-1);
  margin: 0;
  padding: 0;
  list-style: none;

  @include from-tablet {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  @include from-desktop {
    row-gap: rem(56);
    column-gap: var(--fs-space-3);
  }
}

.item {
  display: flex;
  min-width: 0;
}

.empty {
  @include fs-copy(var(--fs-color-gray));
}
</style>
