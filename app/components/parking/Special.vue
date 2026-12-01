<script setup lang="ts">
import type { PageBenefitsBlock } from '#shared/types/page'

const { blocks } = defineProps<{
  blocks: PageBenefitsBlock[]
}>()
</script>

<template>
  <section :class="$style.root" aria-label="Льготы и специальные условия">
    <article
      v-for="(block, blockIndex) in blocks"
      :key="`${block.title}-${blockIndex}`"
      :class="$style.card"
      :aria-labelledby="block.title ? `parking-benefits-${blockIndex}` : undefined"
    >
      <h2
        v-if="block.title"
        :id="`parking-benefits-${blockIndex}`"
        :class="$style.title"
      >
        {{ block.title }}
      </h2>

      <div
        v-for="(group, groupIndex) in block.groups"
        :key="`${group.title}-${groupIndex}`"
        :class="$style.group"
      >
        <h3 v-if="group.title" :class="$style.groupTitle">{{ group.title }}</h3>

        <p v-if="group.description" :class="$style.specialDesc">
          {{ group.description }}
        </p>

        <div v-if="group.rates.length" :class="$style.rates">
          <div
            v-for="(rate, rateIndex) in group.rates"
            :key="`${rate.label}-${rateIndex}`"
            :class="$style.rate"
          >
            <p :class="$style.rateLabel">{{ rate.label }}</p>
            <p :class="$style.rateValue">{{ rate.value }}</p>
          </div>
        </div>

        <div v-if="group.notes.length" :class="$style.notes">
          <p
            v-for="(note, noteIndex) in group.notes"
            :key="noteIndex"
            :class="$style.note"
          >
            {{ note }}
          </p>
        </div>
      </div>
    </article>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-section);
  min-width: 0;

  @include from-desktop {
    flex-direction: row;
    gap: rem(24);
    align-items: stretch;
  }
}

.card {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;
  padding: var(--fs-space-2);
  border-radius: rem(24);
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-desktop {
    gap: rem(40);
    padding: rem(40);
    border-radius: rem(32);
  }
}

.title {
  @include fs-h2;
  margin: 0;
}

.group {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  min-width: 0;
}

.groupTitle {
  margin: 0;
  @include fs-h4;
}

.specialDesc {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;
}

.rates {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);

  @include from-tablet {
    flex-direction: row;
    gap: rem(40);
  }

  @include from-desktop {
    gap: rem(56);
  }
}

.rate {
  display: flex;
  flex-direction: column;
  gap: rem(4);
  min-width: 0;
}

.rateLabel {
  margin: 0;
  @include fs-text-lg;
}

.rateValue {
  margin: 0;
  @include fs-h4;
}

.notes {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
}

.note {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-gray);
  overflow-wrap: break-word;
}
</style>
