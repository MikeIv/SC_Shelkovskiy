<script setup lang="ts">
import type { PageStepsBlock } from '#shared/types/page'

const { title, description, itemsTitle, items } = defineProps<PageStepsBlock>()
</script>

<template>
  <section
    :class="$style.root"
    :aria-labelledby="title ? 'parking-steps-title' : undefined"
  >
    <div :class="$style.inner">
      <h2
        v-if="title"
        id="parking-steps-title"
        :class="$style.title"
      >
        {{ title }}
      </h2>

      <p v-if="description" :class="$style.desc">{{ description }}</p>

      <div v-if="itemsTitle || items.length" :class="$style.listBlock">
        <h3 v-if="itemsTitle" :class="$style.listTitle">{{ itemsTitle }}</h3>

        <ol v-if="items.length" :class="$style.steps">
          <li
            v-for="(step, index) in items"
            :key="`${step.number}-${index}`"
            :class="$style.step"
          >
            <span :class="$style.badge" aria-hidden="true">
              {{ step.number || String(index + 1).padStart(2, '0') }}
            </span>
            <p :class="$style.text">
              {{ step.text || step.title }}
            </p>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  min-width: 0;
}

.inner {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  padding: var(--fs-space-2);
  border-radius: rem(24);
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-desktop {
    gap: rem(24);
    padding: rem(40);
    border-radius: rem(32);
  }
}

.title {
  @include fs-h2;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  margin: 0;
  @include fs-text;
  overflow-wrap: break-word;
}

.listBlock {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.listTitle {
  @include fs-h2;
  margin: 0;
  overflow-wrap: break-word;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  margin: 0;
  padding: 0;
  list-style: none;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.step {
  display: flex;
  gap: var(--fs-space-2);
  align-items: flex-start;
  min-width: 0;
}

.badge {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: rem(60);
  height: rem(68);
  border-radius: rem(999);
  background-color: var(--fs-color-white);
  @include fs-h3;
}

.text {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;
}
</style>