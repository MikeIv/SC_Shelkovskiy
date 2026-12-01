<script setup lang="ts">
import type { PageTariffItem } from '#shared/types/page'

const { title, description, note, items } = defineProps<{
  title: string
  description: string
  /** Примечание блока `tariffs`: HTML из CMS после `sanitizeApiHtml`. */
  note: string
  items: PageTariffItem[]
}>()

type VehicleVariant = 'car' | 'motorcycle'

const VEHICLE_IMAGES: Record<VehicleVariant, string> = {
  car: '/images/parking/car.webp',
  motorcycle: '/images/parking/motorcycle.webp',
}

/**
 * В CMS картинка абонемента — вся карточка (768×306: плашка, круг и транспорт), текст
 * выводится поверх. Без картинки остаётся раскладка из плашки, круга и иконки дизайна.
 */
function vehicleVariant(item: PageTariffItem): VehicleVariant | '' {
  if (/мотоцикл/i.test(item.label)) return 'motorcycle'
  if (/автомобил/i.test(item.label)) return 'car'
  return ''
}

function vehicleImage(item: PageTariffItem): string {
  if (item.image) return item.image
  const variant = vehicleVariant(item)
  return variant ? VEHICLE_IMAGES[variant] : ''
}
</script>

<template>
  <section :class="$style.root" aria-labelledby="parking-pass-title">
    <div :class="$style.heading">
      <h2 id="parking-pass-title" :class="$style.title">{{ title }}</h2>
      <p :class="$style.desc">{{ description }}</p>
    </div>

    <div :class="$style.banners">
      <div :class="$style.cards">
        <article
          v-for="(item, index) in items"
          :key="`${item.label}-${index}`"
          :class="$style.card"
          :data-variant="vehicleVariant(item)"
          :data-media="item.image ? 'cms' : 'design'"
        >
          <img
            v-if="item.image"
            :class="$style.cover"
            :src="item.image"
            alt=""
            width="768"
            height="306"
            loading="lazy"
            decoding="async"
          >

          <div :class="$style.panel">
            <div :class="$style.copy">
              <p :class="$style.label">{{ item.label }}</p>
              <p :class="$style.price">
                <span :class="$style.amount">{{ item.price }}</span>
                <span :class="$style.unit">{{ item.unit }}</span>
              </p>
            </div>

            <span v-if="!item.image" :class="$style.accent" aria-hidden="true" />
          </div>

          <div v-if="!item.image && vehicleImage(item)" :class="$style.visual" aria-hidden="true">
            <img
              :class="$style.vehicle"
              :src="vehicleImage(item)"
              alt=""
              width="420"
              height="280"
              loading="lazy"
              decoding="async"
            >
          </div>
        </article>
      </div>

      <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
      <div v-if="note" :class="$style.contact" v-html="note" />
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-5);
  }
}

.heading {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  min-width: 0;
}

.title {
  @include fs-h2;
  margin: 0;
  overflow-wrap: break-word;

  @include from-desktop {
    @include fs-h1;
  }
}

.desc {
  margin: 0;
  @include fs-text;
  overflow-wrap: break-word;

  @include from-desktop {
    @include fs-h4;
    max-width: rem(907);
    font-weight: 400;
  }
}

.banners {
  display: flex;
  flex-direction: column;
  gap: rem(8);
  min-width: 0;

  @include from-desktop {
    gap: rem(12);
  }
}

.cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: rem(8);
  min-width: 0;

  @include from-desktop {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: rem(24);
  }
}

.card {
  position: relative;
  width: 100%;
  max-width: rem(768);
  aspect-ratio: 768 / 306;
  border-radius: rem(24);
  overflow: clip;

  @include from-desktop {
    border-radius: rem(32);
  }
}

/** Картинка CMS — готовая карточка 768×306: текст ложится поверх неё. */
.cover {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.panel {
  position: relative;
  z-index: z('default');
  width: 100%;
  height: 100%;
  border-radius: rem(24);
  background-color: var(--fs-color-light);

  @include from-desktop {
    width: 75.5%;
    border-radius: rem(32);
  }
}

.card[data-media='cms'] .panel {
  width: 100%;
  background-color: transparent;
}

.copy {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: rem(4);
  justify-content: center;
  max-width: 60%;
  height: 100%;
  padding: var(--fs-space-2);

  @include from-desktop {
    gap: var(--fs-space-2);
    max-width: 55%;
    padding-inline: var(--fs-space-5);
  }
}

.label {
  margin: 0;
  @include fs-text;

  @include from-desktop {
    @include fs-h4;
    font-weight: 400;
  }
}

.price {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin: 0;

  @include from-desktop {
    flex-direction: row;
    gap: rem(6);
    align-items: baseline;
  }
}

.amount {
  @include fs-h2;
}

.unit {
  @include fs-h3;
}

.accent {
  position: absolute;
  top: 50%;
  right: 8%;
  width: 44%;
  aspect-ratio: 1;
  border-radius: 50%;
  background-color: var(--fs-color-beige);
  transform: translateY(-50%);
}

.visual {
  position: absolute;
  top: 50%;
  right: 2%;
  z-index: z('default');
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 46%;
  pointer-events: none;
  transform: translateY(-50%);
}

.vehicle {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  transform: scaleX(-1);
}

.card[data-variant='motorcycle'] .vehicle {
  max-width: rem(300);

  @include from-desktop {
    max-width: rem(360);
  }
}

.card[data-variant='car'] .vehicle {
  max-width: rem(320);

  @include from-desktop {
    max-width: rem(400);
  }
}

.contact {
  margin: 0;
  padding: var(--fs-space-2);
  border-radius: rem(24);
  overflow-wrap: break-word;
  background-color: var(--fs-color-beige);
  @include fs-text;

  @include from-desktop {
    padding: var(--fs-space-3);
    @include fs-text-lg;
    border-radius: rem(32);
  }

  p {
    margin: 0;
  }

  p + p {
    margin-top: var(--fs-space-2);
  }

  a {
    color: inherit;
  }
}
</style>
