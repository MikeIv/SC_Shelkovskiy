<script setup lang="ts">
definePageMeta({
  patternSide: 'left',
  patternSideDesktop: 'right',
})

/** Кинотеатр в ТРЦ; пункт меню и крошки — «Кино». */
const pageTitle = 'Кино Окко Щелковский'

const breadcrumbItems = [
  { label: 'Главная', to: '/' },
  { label: 'Кино' },
]

const { items, days, isDemo, pending } = useCinema()

/** Виджет Афиши не поднялся — оставляем странице пустое состояние. */
const widgetFailed = ref(false)

/** Выбранный день; пустая строка — активен первый день, пришедший от API. */
const selectedDate = ref('')

const activeDay = computed(
  () => days.value.find((day) => day.date === selectedDate.value) ?? days.value[0],
)

const films = computed(() => activeDay.value?.items ?? items.value)

/**
 * Встроенное расписание Афиши — только когда API окончательно не ответил: на клиентском
 * переходе запрос ещё идёт, и тяжёлый iframe поднимать незачем.
 */
const showWidget = computed(() => !widgetFailed.value && !pending.value && isDemo.value)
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

    <template v-else>
      <CinemaDays
        v-if="days.length"
        :days="days"
        :active-date="activeDay?.date ?? ''"
        @select="selectedDate = $event"
      />

      <CinemaCatalog :items="films" />
    </template>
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
</style>
