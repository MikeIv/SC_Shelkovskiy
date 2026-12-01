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
      <div v-if="title || description" :class="$style.intro">
        <h2
          v-if="title"
          id="parking-steps-title"
          :class="$style.title"
        >
          {{ title }}
        </h2>

        <p v-if="description" :class="$style.desc">{{ description }}</p>
      </div>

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

/**
 * Кадр 3346:40593 (desk): карточка 1560×403 — заголовок с описанием слева (717),
 * «Условия» справа (540), зазор 98; на планшете и телефоне блоки идут в одну колонку
 * (736×383 и 343×467).
 */
.inner {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  min-width: 0;
  padding: var(--fs-space-2);
  border-radius: var(--fs-radius-2xl);
  background-color: var(--fs-color-light);
  overflow: clip;

  @include from-tablet {
    padding: var(--fs-space-3);
  }

  @include from-desktop {
    display: grid;
    grid-template-columns: 50.64% 38.14%;
    column-gap: 6.92%;
    align-items: start;
    padding: rem(72);
    border-radius: var(--fs-radius-3xl);
  }
}

.intro {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-2);
  }
}

.title {
  @include fs-type(var(--fs-font-display), rem(28), 400, 1);
  margin: 0;
  overflow-wrap: break-word;

  @include from-desktop {
    @include fs-h2;
  }
}

.desc {
  margin: 0;
  @include fs-text-lg;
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
  @include fs-type(var(--fs-font-display), rem(28), 400, 1.25);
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

  @include from-desktop {
    align-items: center;
  }
}

.badge {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: rem(60);
  height: rem(68);
  border-radius: var(--fs-radius-pill);
  background-color: var(--fs-color-white);
  @include fs-h3;

  @include from-desktop {
    width: rem(78);
    height: rem(88);
  }
}

.text {
  margin: 0;
  @include fs-text-lg;
  overflow-wrap: break-word;
}
</style>
