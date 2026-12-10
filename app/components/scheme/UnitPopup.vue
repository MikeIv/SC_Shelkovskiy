<script setup lang="ts">
/**
 * Попап арендатора на схеме: карточка поверх верхнего края схемы.
 *
 * Mobile — компактная карточка: логотип, чип этажа, название, категория и ссылка
 * «Подробнее»; кнопка закрытия справа по центру. Tablet и desktop — та же карточка
 * шире, с названием в одну строку и круглой стрелкой вместо текстовой ссылки.
 *
 * Ссылки нет, когда у арендатора нет страницы в каталоге: остаются название и этаж.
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

    <div :class="$style.info">
      <p :class="$style.floor">{{ unit.floorLabel }}</p>

      <div :class="$style.title">
        <p :class="$style.name">{{ unit.name }}</p>
        <p v-if="unit.category" :class="$style.category">{{ unit.category }}</p>

        <NuxtLink
          v-if="unit.to"
          :class="$style.more"
          :to="unit.to"
          :aria-label="`Подробнее: ${unit.name}`"
        >
          Подробнее
        </NuxtLink>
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
  position: absolute;
  top: rem(-20);
  right: 0;
  left: 0;
  z-index: z('dropdown');
  display: flex;
  gap: rem(16);
  align-items: center;
  padding: rem(16);
  /* Справа остаётся место под кнопку закрытия. */
  padding-right: rem(48);
  border-radius: rem(32);
  background-color: var(--fs-color-white);
  box-shadow: 0 rem(-8) rem(80) rgb(172 172 172 / 25%);

  @include from-tablet {
    top: rem(24);
    right: auto;
    left: rem(24);
    width: rem(475);
    padding-right: rem(16);
    box-shadow: 0 rem(8) rem(40) rgb(1 1 1 / 8%);
  }

  @include from-desktop {
    top: rem(40);
    left: rem(40);
    width: rem(508);
  }

  /* Фокус ставится программно: рамку вокруг карточки не рисуем, её показывают ссылки. */
  &:focus-visible {
    outline: none;
  }
}

.media {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(56);
  height: rem(56);
  border-radius: rem(32);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-tablet {
    width: rem(120);
    height: rem(120);
  }
}

.logo {
  display: block;
  width: rem(44);
  height: rem(44);
  object-fit: contain;

  @include from-tablet {
    width: rem(90);
    height: rem(90);
  }
}

.monogram {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  @include fs-h4;
  color: var(--fs-color-gray);
  background-color: var(--fs-color-light);

  @include from-tablet {
    @include fs-h2;
  }
}

.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: rem(8);
  min-width: 0;
}

.title {
  display: flex;
  flex-direction: column;
  gap: rem(4);
  min-width: 0;
}

.floor {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  height: rem(24);
  margin: 0;
  padding: 0 rem(8);
  border-radius: rem(1000);
  @include fs-text-sm;
  color: var(--fs-color-white);
  background-color: var(--fs-color-black);

  @include from-desktop {
    height: rem(30);
    padding: 0 rem(12);
  }
}

.name {
  @include fs-text-md;
  @include fs-line-clamp(2, false);
  margin: 0;
  color: var(--fs-color-black);

  @include from-tablet {
    @include fs-h4;
    @include fs-line-clamp(1, false);
  }
}

.category {
  @include fs-text-lg;
  @include fs-line-clamp(2, false);
  margin: 0;
  color: var(--fs-color-gray);

  @include from-tablet {
    @include fs-line-clamp(1, false);
  }
}

.more {
  @include fs-text-sm;
  color: var(--fs-color-gray);
  text-decoration: none;
  transition: color 0.2s ease;

  @include from-tablet {
    display: none;
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (hover: hover) {
    &:hover {
      color: var(--fs-color-black);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.arrow {
  display: none;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  color: var(--fs-color-black);
  text-decoration: none;

  @include from-tablet {
    display: inline-flex;
  }

  @include from-desktop {
    width: rem(56);
    height: rem(56);
  }

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.arrowIcon {
  width: rem(20);
  height: rem(20);

  @include from-desktop {
    width: rem(24);
    height: rem(24);
  }
}

.close {
  position: absolute;
  top: 50%;
  right: rem(24);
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
  transform: translateY(-50%);

  @include from-tablet {
    display: none;
  }

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.closeIcon {
  width: rem(24);
  height: rem(24);
}
</style>
