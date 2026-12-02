<script setup lang="ts">
import type { EventAfishaItem } from '#shared/types/events'

defineProps<{
  items: EventAfishaItem[]
}>()
</script>

<template>
  <div :class="$style.root">
    <ul v-if="items.length" :class="$style.list">
      <li
        v-for="item in items"
        :key="item.id"
        :class="$style.item"
      >
        <EventsAfisha :item="item" />
      </li>
    </ul>

    <p v-else :class="$style.empty">
      Сейчас нет мероприятий
    </p>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  width: 100%;
}

.list {
  @include fs-stack(var(--fs-space-5));
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  min-width: 0;
}

.empty {
  @include fs-copy(var(--fs-color-gray));
}
</style>
