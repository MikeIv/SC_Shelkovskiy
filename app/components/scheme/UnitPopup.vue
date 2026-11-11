<script setup lang="ts">
/**
 * Попап арендатора на схеме (Figma: «Схема / Нажали на павильон»).
 *
 * Desktop (node 3011:39084) — карточка 600×152 поверх схемы: логотип слева,
 * чип этажа, название, категория и чёрная стрелка на страницу арендатора.
 * Mobile (node 3011:39110) — нижний лист: логотип по центру, чип, название,
 * категория, стрелка и кнопка закрытия.
 *
 * Кнопка-стрелка показывается только когда у арендатора есть страница в каталоге:
 * помещения без карточки арендатора остаются с названием и этажом.
 */
import type { SchemeUnitInfo } from '#shared/types/scheme'

const props = defineProps<{
  unit: SchemeUnitInfo
}>()

const emit = defineEmits<{
  close: []
}>()

/** Заглушка вместо логотипа: первая буква названия. */
const initial = computed(() => props.unit.name.trim().charAt(0).toUpperCase() || '?')
</script>

<template>
  <div
    :class="$style.root"
    role="dialog"
    aria-modal="false"
    :aria-label="unit.name"
    tabindex="-1"
  >
    <div :class="$style.media">
      <img
        v-if="unit.logoSrc"
        :class="$style.logo"
        :src="unit.logoSrc"
        :alt="unit.logoAlt || unit.name"
        decoding="async"
      >
      <span v-else :class="$style.monogram" aria-hidden="true">{{ initial }}</span>
    </div>

    <div :class="$style.row">
      <div :class="$style.info">
        <p :class="$style.floor">{{ unit.floorLabel }}</p>

        <div :class="$style.titles">
          <p :class="$style.name">{{ unit.name }}</p>
          <p v-if="unit.category" :class="$style.category">{{ unit.category }}</p>
        </div>
      </div>

      <NuxtLink
        v-if="unit.to"
        :class="$style.arrow"
        :to="unit.to"
        :aria-label="`Подробнее: ${unit.name}`"
      >
        <UIcon name="local:arrow-right" :class="$style.arrowIcon" aria-hidden="true" />
      </NuxtLink>
    </div>

    <button
      type="button"
      :class="$style.close"
      aria-label="Закрыть информацию о магазине"
      @click="emit('close')"
    >
      <UIcon name="local:cross" :class="$style.closeIcon" aria-hidden="true" />
    </button>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: z('dropdown');
  display: flex;
  flex-direction: column;
  gap: rem(16);
  padding: rem(16);
  padding-bottom: max(rem(16), env(safe-area-inset-bottom));
  border-radius: rem(32) rem(32) 0 0;
  background-color: var(--fs-color-white);
  box-shadow: 0 rem(-8) rem(40) rgb(1 1 1 / 8%);

  @include from-tablet {
    position: absolute;
    top: rem(40);
    bottom: auto;
    left: rem(40);
    flex-direction: row;
    align-items: center;
    width: rem(600);
    padding: rem(16);
    border-radius: rem(32);
    box-shadow: 0 rem(8) rem(40) rgb(1 1 1 / 8%);
  }
}

.media {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  align-self: center;
  justify-content: center;
  width: rem(100);
  height: rem(100);
  border-radius: rem(32);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-tablet {
    align-self: auto;
    width: rem(120);
    height: rem(120);
  }
}

.logo {
  display: block;
  width: rem(90);
  height: rem(90);
  object-fit: contain;
}

.monogram {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  @include fs-h2;
  color: var(--fs-color-gray);
  background-color: var(--fs-color-light);
}

.row {
  display: flex;
  gap: rem(16);
  align-items: flex-end;
  justify-content: space-between;
  min-width: 0;

  @include from-tablet {
    flex: 1;
    align-items: center;
    justify-content: flex-start;
  }
}

.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: rem(12);
  min-width: 0;
}

.floor {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  height: rem(24);
  margin: 0;
  padding: 0 rem(10);
  border-radius: rem(1000);
  color: var(--fs-color-white);
  background-color: var(--fs-color-black);
  @include fs-text-md;

  @include from-tablet {
    height: rem(30);
    padding: 0 rem(12);
    @include fs-text-sm;
  }
}

.titles {
  display: flex;
  flex-direction: column;
  gap: rem(4);
  min-width: 0;
}

.name {
  @include fs-h4;
  display: -webkit-box;
  margin: 0;
  color: var(--fs-color-black);
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;

  @include from-tablet {
    -webkit-line-clamp: 1;
  }
}

.category {
  @include fs-text-lg;
  margin: 0;
  color: var(--fs-color-gray);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.arrow {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(24);
  height: rem(24);
  color: var(--fs-color-black);
  text-decoration: none;

  /* Стрелка по макету — 24 px; зона нажатия больше за счёт псевдоэлемента. */
  &::after {
    position: absolute;
    inset: rem(-10);
    content: '';
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(6);
  }
}

.arrowIcon {
  width: rem(24);
  height: rem(24);
}

.close {
  position: absolute;
  top: rem(16);
  right: rem(16);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: rem(24);
  height: rem(24);
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--fs-color-black);
  background-color: transparent;
  cursor: pointer;
  appearance: none;

  @include from-tablet {
    display: none;
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.closeIcon {
  width: rem(24);
  height: rem(24);
}
</style>
