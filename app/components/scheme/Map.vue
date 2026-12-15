<script setup lang="ts">
import type { SchemeAmenityMarker, SchemeFloorPlan, SchemeUnit } from '#shared/types/scheme'

const props = withDefaults(
  defineProps<{
    floor: SchemeFloorPlan
    highlightedUnitId?: string | null
    /** Точки выбранного вида удобств; пусто — маркеров на схеме нет. */
    amenities?: SchemeAmenityMarker[]
    /** Выбранная точка удобства — подсвечивается фоном, как помещение арендатора. */
    selectedAmenityId?: string | null
    /** Масштаб подложки: 1 — весь этаж, 2 — вдвое крупнее. */
    zoom?: number
  }>(),
  {
    highlightedUnitId: null,
    amenities: () => [],
    selectedAmenityId: null,
    zoom: 1,
  },
)

const emit = defineEmits<{
  'select-unit': [unit: SchemeUnit]
  'select-amenity': [marker: SchemeAmenityMarker]
}>()

const hasUnits = computed(() => props.floor.units.length > 0)

const rootStyle = computed(() => ({
  aspectRatio: `${props.floor.width} / ${props.floor.height}`,
  '--scheme-zoom': String(props.zoom),
}))

/** Позиция маркера — в процентах от подложки, чтобы масштабироваться вместе с ней. */
function markerStyle(marker: SchemeAmenityMarker): Record<string, string> {
  const style: Record<string, string> = {
    left: `${(marker.x / props.floor.width) * 100}%`,
    top: `${(marker.y / props.floor.height) * 100}%`,
  }
  const plate = marker.plate

  if (plate) {
    // Плашка лежит в координатах viewBox, поэтому её доли плана дают тот же контур
    // на любом масштабе; скругление — доля стороны, она квадратная.
    style.width = `${(plate.size / props.floor.width) * 100}%`
    style.height = `${(plate.size / props.floor.height) * 100}%`
    style.borderRadius = `${(plate.radius / plate.size) * 100}%`
  }

  return style
}

function onUnitClick(unit: SchemeUnit): void {
  emit('select-unit', unit)
}

function onAmenityClick(marker: SchemeAmenityMarker): void {
  emit('select-amenity', marker)
}
</script>

<template>
  <div :class="$style.root" :style="rootStyle" data-scheme-surface>
    <img
      :class="$style.bg"
      :src="floor.backgroundSrc"
      :alt="floor.backgroundAlt"
      decoding="async"
      draggable="false"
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

    <button
      v-for="marker in amenities"
      :key="marker.id"
      type="button"
      :class="$style.marker"
      :style="markerStyle(marker)"
      :data-amenity="marker.code"
      :data-compact="marker.compact ? 'true' : undefined"
      :data-plate="marker.plate ? 'true' : undefined"
      :data-active="selectedAmenityId === marker.id ? 'true' : undefined"
      :aria-pressed="selectedAmenityId === marker.id"
      :aria-label="marker.label"
      :title="marker.label"
      @click="onAmenityClick(marker)"
    >
      <UIcon v-if="!marker.plate" :name="marker.icon" :class="$style.markerIcon" aria-hidden="true" />
    </button>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  flex: 0 0 auto;
  width: auto;
  height: calc(100% * var(--scheme-zoom, 1));
  border-radius: rem(32);
  background-color: var(--fs-color-scheme-bg);
  overflow: clip;

  @include from-desktop {
    width: calc(100% * var(--scheme-zoom, 1));
    height: auto;
    border-radius: rem(60);
  }
}

.bg {
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
  object-fit: fill;
  -webkit-user-drag: none;
}

.svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.marker {
  position: absolute;
  z-index: z('default');
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: rem(32);
  height: rem(32);
  margin: 0;
  padding: 0;
  border: rem(2) solid var(--fs-color-beige);
  border-radius: 50%;
  color: var(--fs-color-black);
  background-color: var(--fs-color-beige);
  box-shadow: 0 rem(2) rem(8) color-mix(in srgb, var(--fs-color-black) 12%, transparent);
  cursor: pointer;
  appearance: none;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
  transform: translate(-50%, -50%);

  @include from-desktop {
    width: rem(44);
    height: rem(44);
  }

  &[data-active='true'] {
    border-color: var(--fs-color-black);
    color: var(--fs-color-white);
    background-color: var(--fs-color-black);
  }

  /* Плотная колонка точек: обычная метка перекрывает соседние. */
  &[data-compact='true'] {
    width: rem(12);
    height: rem(12);
    border-width: rem(1);

    @include from-desktop {
      width: rem(14);
      height: rem(14);
    }
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (hover: hover) {
    &:not([data-active='true']):hover {
      border-color: var(--fs-color-black);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.markerIcon {
  width: rem(20);
  height: rem(20);

  @include from-desktop {
    width: rem(24);
    height: rem(24);
  }
}

/**
 * Плашка вида: значок уже нарисован в подложке, поэтому метка меняет только её фон —
 * тем же приёмом, что подсветка помещения арендатора.
 */
.marker[data-plate='true'] {
  border: 0;
  background-color: color-mix(in srgb, var(--fs-color-beige) 85%, transparent);
  box-shadow: none;
  mix-blend-mode: multiply;

  /* Видимая плашка на мобильной схеме меньше точки нажатия. */
  &::after {
    position: absolute;
    top: 50%;
    left: 50%;
    width: rem(32);
    height: rem(32);
    content: '';
    transform: translate(-50%, -50%);
  }

  @include from-desktop {
    &::after {
      width: rem(44);
      height: rem(44);
    }
  }

  &[data-active='true'] {
    background-color: var(--fs-color-beige);
    outline: rem(2) solid var(--fs-color-black);
  }

  @media (hover: hover) {
    &:not([data-active='true']):hover {
      background-color: var(--fs-color-beige);
    }
  }
}

.marker[data-compact='true'] .markerIcon {
  width: rem(7);
  height: rem(7);

  @include from-desktop {
    width: rem(8);
    height: rem(8);
  }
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
