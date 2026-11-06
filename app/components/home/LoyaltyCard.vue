<script setup lang="ts">
import type { HomeLoyaltyCardVariant } from '#shared/types/home'

withDefaults(
  defineProps<{
    id: string
    title: string
    description: string
    variant: HomeLoyaltyCardVariant
    imageSrc: string
    imageAlt: string
    buttonLabel: string
    to?: string
  }>(),
  {
    to: undefined,
  },
)
</script>

<template>
  <article :id="id" :class="$style.root" :data-variant="variant">
    <div :class="$style.content">
      <h3 :class="$style.title">{{ title }}</h3>
      <p :class="$style.description">{{ description }}</p>

      <UiButton :class="$style.action" :to="to">
        {{ buttonLabel }}
      </UiButton>
    </div>

    <div :class="$style.illustration">
      <div :class="$style.stage">
        <img
          :src="imageSrc"
          :alt="imageAlt"
          :class="$style.image"
          loading="lazy"
          decoding="async"
        >
      </div>
    </div>
  </article>
</template>

<style module lang="scss">
@use 'tools' as *;

$loyalty-hover-ease: cubic-bezier(0.33, 1, 0.18, 1);
$loyalty-hover-duration: 0.65s;

.root {
  position: relative;
  height: rem(414);
  border-radius: var(--fs-radius-3xl);
  background-color: var(--fs-color-light);
  overflow: hidden;
  transition: border-radius $loyalty-hover-duration $loyalty-hover-ease;

  &[data-variant='gift'] {
    /* Mob Figma 343×414: текст ниже и уже. */
    .content {
      top: rem(124);
      width: min(calc(100% - rem(60)), rem(284));
    }
  }

  @include from-desktop {
    height: rem(488);

    &[data-variant='gift'] .content {
      top: rem(56);
      width: min(calc(100% - rem(48)), rem(632));
    }
  }

  /* Раскрытие CTA только на устройствах с hover; на touch кнопка всегда видна. */
  @media (hover: hover) {
    &:hover,
    &:focus-within {
      border-radius: var(--fs-radius-pill);

      .content {
        top: 50%;
        transform: translate(-50%, calc(-50% - rem(12)));
      }

      .illustration {
        opacity: 0;
        transform: scale(0.98);
      }

      .action {
        opacity: 1;
        transition-delay: 0.18s;
        visibility: visible;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.content {
  position: absolute;
  top: rem(48);
  left: 50%;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: rem(12);
  align-items: center;
  width: min(calc(100% - rem(32)), rem(311));
  text-align: center;
  transition:
    top $loyalty-hover-duration $loyalty-hover-ease,
    transform $loyalty-hover-duration $loyalty-hover-ease;
  transform: translateX(-50%);

  @include from-desktop {
    top: rem(56);
    gap: var(--fs-space-2);
    width: min(calc(100% - rem(48)), rem(632));
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.title {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
}

.description {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.action {
  opacity: 1;
  transition:
    opacity 0.45s ease,
    visibility 0.45s ease;
  visibility: visible;

  @include from-desktop {
    margin-top: var(--fs-space-2);
  }

  @media (hover: hover) {
    opacity: 0;
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    transition: none;
    visibility: visible;
  }
}

.illustration {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition:
    opacity 0.55s $loyalty-hover-ease 0.04s,
    transform 0.55s $loyalty-hover-ease 0.04s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

/* Mob: фиксированная сцена 343px — размер иллюстрации не плывёт на широкой карточке. */
.stage {
  position: absolute;
  inset-block: 0;
  left: 50%;
  width: rem(343);
  max-width: 100%;
  transform: translateX(-50%);

  @include from-tablet {
    inset: 0;
    width: auto;
    max-width: none;
    transform: none;
  }
}

/**
 * Позиции — проценты от карточки из Figma (Card and loyalty): у карточек блока
 * разные композиции, поэтому изображение одно, а раскладка задаётся вариантом.
 */
.image {
  position: absolute;
  height: auto;
}

.root[data-variant='loyalty'] .image {
  top: 55.83%;
  left: 15.97%;
  width: 69.22%;

  @include from-tablet {
    top: 50.84%;
    left: 10.81%;
    width: 79.21%;
  }

  @include from-desktop {
    top: 34.63%;
    left: 17.19%;
    width: 65.63%;
  }
}

.root[data-variant='gift'] .image {
  top: 53.83%;
  left: 0.24%;
  width: 97.84%;

  @include from-tablet {
    width: 94.27%;
  }

  @include from-desktop {
    top: 34.94%;
    left: 12.57%;
    width: 78.13%;
  }
}
</style>
