<script setup lang="ts">
const pageTitle = 'Кино'

const breadcrumbItems = [
  { label: 'Главная', to: '/' },
  { label: pageTitle },
]

const { items, isDemo } = useCinema()

/** Виджет Афиши не поднялся — оставляем странице пустое состояние. */
const widgetFailed = ref(false)

/**
 * Расписание из `days` появится отдельной задачей. Пока карточек от API нет — показываем
 * встроенное расписание Афиши, оно же остаётся запасным вариантом страницы.
 */
const showWidget = computed(
  () => !widgetFailed.value && (isDemo.value || items.value.length === 0),
)
</script>

<template>
  <LayoutInnerPage :title="pageTitle">
    <template #lead>
      <UiBreadcrumbs :items="breadcrumbItems" />
    </template>

    <section
      v-if="showWidget"
      :class="$style.widget"
      aria-labelledby="cinema-widget-title"
    >
      <h2 id="cinema-widget-title" :class="$style.widgetTitle">Расписание кинотеатра</h2>

      <CinemaWidget @failed="widgetFailed = true" />
    </section>

    <p v-else :class="$style.empty">
      Расписание сеансов появится позже.
    </p>
  </LayoutInnerPage>
</template>

<style module lang="scss">
@use 'tools' as *;

.widget {
  @include fs-stack(var(--fs-space-3));
  width: 100%;
}

.widgetTitle {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
}

.empty {
  margin: 0;
  @include fs-copy(var(--fs-color-gray));
}
</style>
