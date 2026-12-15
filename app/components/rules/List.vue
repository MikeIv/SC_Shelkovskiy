<script setup lang="ts">
import type { RulesDocument } from '#shared/types/rules'

const { items, label = 'Документы с правилами' } = defineProps<{
  items: readonly RulesDocument[]
  /** `aria-label` списка: у раздела политики он свой. */
  label?: string
}>()
</script>

<template>
  <ul
    :class="$style.list"
    :aria-label="label"
  >
    <li
      v-for="item in items"
      :key="item.id"
    >
      <a
        :class="$style.link"
        :href="item.href"
        target="_blank"
        rel="noopener noreferrer"
      >
        <UIcon
          name="local:file-dock"
          :class="$style.icon"
          aria-hidden="true"
        />
        <span :class="$style.title">{{ item.title }}</span>
      </a>
    </li>
  </ul>
</template>

<style module lang="scss">
@use 'tools' as *;

.list {
  display: grid;
  gap: var(--fs-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.link {
  display: flex;
  gap: var(--fs-space-2);
  align-items: center;
  min-width: 0;
  padding: var(--fs-space-3);
  border-radius: var(--fs-radius-3xl);
  color: var(--fs-color-black);
  text-decoration: none;
  background-color: var(--fs-color-light);
  transition: background-color 0.2s ease;

  @media (hover: hover) {
    &:hover {
      background-color: var(--fs-color-light-hover);
    }
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.icon {
  flex-shrink: 0;
  width: rem(32);
  height: rem(32);
}

.title {
  min-width: 0;
  @include fs-h4;
  overflow-wrap: break-word;
}
</style>
