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
/**
 * Визуально скрыто и вне потока: в сетке и flex-контейнерах формы поле
 * не занимает отдельную ячейку и не сдвигает остальные.
 */
.root {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  white-space: nowrap;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
