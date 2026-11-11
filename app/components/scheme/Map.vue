<script setup lang="ts">
import type { SchemeFloorPlan, SchemeUnit } from '#shared/types/scheme'

const props = withDefaults(
  defineProps<{
    floor: SchemeFloorPlan
    highlightedUnitId?: string | null
  }>(),
  {
    highlightedUnitId: null,
  },
)

const emit = defineEmits<{
  'select-unit': [unit: SchemeUnit]
}>()

const hasUnits = computed(() => props.floor.units.length > 0)

const rootStyle = computed(() => ({
  aspectRatio: `${props.floor.width} / ${props.floor.height}`,
}))

function onUnitClick(unit: SchemeUnit): void {
  emit('select-unit', unit)
}
</script>

<template>
  <div :class="$style.root" :style="rootStyle">
    <img
      :class="$style.bg"
      :src="floor.backgroundSrc"
      :alt="floor.backgroundAlt"
      decoding="async"
    >

    <svg
      v-if="hasUnits"
      :class="$style.svg"
      :viewBox="`0 0 ${floor.width} ${floor.height}`"
      role="group"
      aria-label="Помещения на схеме"
    >
      <g
        v-for="unit in floor.units"
        :key="unit.id"
        :class="$style.unit"
        :data-unit="unit.id"
        :data-status="unit.status"
        :data-active="highlightedUnitId === unit.id ? 'true' : undefined"
        role="button"
        tabindex="0"
        :aria-label="unit.status === 'coming-soon' ? `${unit.name}, скоро открытие` : unit.name"
        @click="onUnitClick(unit)"
        @keydown.enter.prevent="onUnitClick(unit)"
        @keydown.space.prevent="onUnitClick(unit)"
      >
        <path :d="unit.path" />
      </g>
    </svg>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  flex: 0 0 auto;
  width: auto;
  height: 100%;
  border-radius: rem(32);
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-desktop {
    width: 100%;
    height: auto;
    border-radius: rem(60);
  }
}

.bg {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: fill;
}

.svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.unit {
  cursor: pointer;
  outline: none;

  path {
    transition: fill 0.2s ease;
    fill: transparent;
  }

  &[data-active='true'] path,
  &:focus-visible path {
    mix-blend-mode: multiply;
    fill: color-mix(in srgb, var(--fs-color-beige) 85%, transparent);
  }

  &:focus-visible path {
    stroke: var(--fs-color-black);
    stroke-width: 3;
  }

  @media (hover: hover) {
    &:hover path {
      mix-blend-mode: multiply;
      fill: color-mix(in srgb, var(--fs-color-beige) 85%, transparent);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    path {
      transition: none;
    }
  }
}
</style>
