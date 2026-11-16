<script setup lang="ts">
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'
import { loyaltySoon } from '~/data/loyaltyPage'

const { breadcrumbs } = defineProps<{
  breadcrumbs: UiBreadcrumbItem[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="loyalty-soon-title">
    <div :class="$style.chrome">
      <UiBreadcrumbs :items="breadcrumbs" />

      <div :class="$style.copy">
        <h1 id="loyalty-soon-title" :class="$style.title">
          {{ loyaltySoon.title }}
        </h1>
        <p :class="$style.note">{{ loyaltySoon.note }}</p>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

/* Figma: первый экран 750 (Mob/Tab) и 900 (Desk) с фото-фоном и скруглением снизу. */
.root {
  display: flex;
  flex-direction: column;
  min-height: rem(750);
  color: var(--fs-color-black);
  background-color: var(--fs-color-beige);
  background-image: url('/images/loyalty/soon-hero-mobile.jpg');
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  overflow: clip;
  border-end-start-radius: rem(32);
  border-end-end-radius: rem(32);

  @include from-tablet {
    background-image: url('/images/loyalty/soon-hero-desktop.jpg');
  }

  @include from-desktop {
    min-height: rem(900);
    border-end-start-radius: rem(60);
    border-end-end-radius: rem(60);
  }
}

.chrome {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fs-space-4);
  justify-content: space-between;
  padding: calc(var(--fs-header-height) + var(--fs-space-3)) var(--fs-grid-margin)
    var(--fs-space-4);

  @include from-desktop {
    padding-top: rem(203);
    padding-bottom: rem(182);
    padding-inline: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
  }
}

/* Ширина блока заголовка из макета — держит перенос строки на десктопе. */
.copy {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  max-width: rem(1259);
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.note {
  margin: 0;
  @include fs-text;
}
</style>
