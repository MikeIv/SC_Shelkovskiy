<script setup lang="ts">
import type { UiBreadcrumbItem } from '~/components/ui/Breadcrumbs.vue'

const {
  title,
  description,
  shapesSrc,
  imageSrc,
  breadcrumbs,
} = defineProps<{
  title: string
  description: string
  shapesSrc: string
  /** Композиция подарочных карт: одно изображение, углы карт уже в самом файле. */
  imageSrc: string
  breadcrumbs: UiBreadcrumbItem[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="gift-cards-hero-title">
    <div :class="$style.bg" aria-hidden="true">
      <img
        :class="$style.shapes"
        :src="shapesSrc"
        alt=""
        width="1893"
        height="1888"
        decoding="async"
      >
    </div>

    <div :class="$style.chrome">
      <UiBreadcrumbs :items="breadcrumbs" />

      <div :class="$style.body">
        <div :class="$style.copy">
          <h1 id="gift-cards-hero-title" :class="$style.title">
            {{ title }}
          </h1>
          <p v-if="description" :class="$style.desc">{{ description }}</p>
        </div>

        <div :class="$style.media" aria-hidden="true">
          <img
            :class="$style.image"
            :src="imageSrc"
            alt=""
            width="1200"
            height="720"
            decoding="async"
            fetchpriority="high"
          >
        </div>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  display: flex;
  flex-direction: column;
  @include fs-banner-height($desktop: 900, $mobile: 750);
  color: var(--fs-color-black);
  background-image: linear-gradient(
    115deg,
    #ede3d1 3%,
    #f8f1e6 52%,
    #ede3d1 100%
  );
  overflow: clip;
  border-end-start-radius: rem(32);
  border-end-end-radius: rem(32);

  @include from-desktop {
    border-end-start-radius: rem(60);
    border-end-end-radius: rem(60);
  }
}

.bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.shapes {
  position: absolute;
  top: rem(-80);
  left: 35%;
  width: rem(900);
  max-width: none;
  height: auto;
  opacity: 0.9;

  @include from-desktop {
    top: rem(-170);
    left: 26%;
    width: rem(1400);
  }

  @include from-wide {
    width: rem(1893);
  }
}

.chrome {
  position: relative;
  z-index: z('default');
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fs-space-4);
  justify-content: space-between;
  padding: calc(var(--fs-header-height) + var(--fs-space-3))
    var(--fs-grid-margin) var(--fs-space-4);

  @include from-desktop {
    gap: var(--fs-space-5);
    padding-top: rem(203);
    padding-bottom: rem(100);
    padding-inline: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
  }
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-5);
  min-width: 0;

  @include from-desktop {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.copy {
  @include fs-stack();
  min-width: 0;
  max-width: rem(760);
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  margin: 0;
  @include fs-plain-text;
  @include fs-text;
}

/**
 * Карты — композиция из CMS. На мобильном и планшете кадры макета ставят их
 * над текстом и прижимают к правому краю с выходом за вьюпорт (кадр режет
 * внешнюю карту), на десктопе — в одну строку с текстом и крупнее.
 */
.media {
  position: relative;
  align-self: flex-end;
  order: -1;
  width: 113%;
  margin-right: -29%;
  pointer-events: none;

  @include from-tablet {
    width: 86%;
    margin-right: -18%;
  }

  @include from-desktop {
    flex: 0 0 auto;
    align-self: flex-end;
    order: 0;
    width: clamp(rem(600), 46vw, rem(820));
    margin-right: rem(-40);
    margin-bottom: rem(-100);
  }
}

.image {
  display: block;
  width: 100%;
  height: auto;
}
</style>
