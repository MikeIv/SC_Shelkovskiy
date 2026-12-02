<script setup lang="ts">
/**
 * Хонейпот для форм: невидимое поле, которое заполняет только бот.
 * Пустым в тело не попадает — поля со значением собирают контракты в `shared/api/mutations.ts`.
 */
withDefaults(defineProps<{ name?: string }>(), { name: 'website_url' })

const model = defineModel<string>({ default: '' })
</script>

<template>
  <!-- `inert` убирает поле из фокуса и из дерева доступности, но оставляет его в форме. -->
  <input
    v-model="model"
    :class="$style.root"
    type="text"
    :name="name"
    tabindex="-1"
    autocomplete="off"
    inert
  >
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-visually-hidden;
}
</style>
