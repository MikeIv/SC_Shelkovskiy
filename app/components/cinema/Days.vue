<script setup lang="ts">
import type { CinemaDay } from '#shared/types/cinema'
import { formatApiDate, formatApiScheduleDay } from '#shared/utils/formatApiDate'

/**
 * Лента дней расписания: месяц и круглые чипы «будень + число».
 * Дата выбранного дня живёт в странице, компонент только сообщает о выборе.
 */

const { days, activeDate } = defineProps<{
  days: CinemaDay[]
  /** `YYYY-MM-DD` выбранного дня; пустая строка — активен первый день из `days`. */
  activeDate: string
}>()

const emit = defineEmits<{ select: [date: string] }>()

const { viewportRef, trackRef, isDesktop, hasOverflow, canScrollNext, scrollByCard } =
  useScrollCarousel()

type DayChip = {
  date: string
  weekday: string
  day: string
  /** Месяц в именительном падеже — подпись над лентой. */
  month: string
  /** Доступное имя кнопки: «Пт, 4 декабря». */
  label: string
}

const chips = computed<DayChip[]>(() =>
  days.flatMap((day) => {
    const parts = formatApiScheduleDay(day.date)
    if (!parts) return []

    return [
      {
        date: day.date,
        weekday: parts.weekday,
        day: parts.day,
        month: parts.month,
        label: `${parts.weekday}, ${formatApiDate(day.date)}`,
      },
    ]
  }),
)

/** Что считать активным днём: выбранный или первый по порядку API. */
const activeChip = computed(
  () => chips.value.find((chip) => chip.date === activeDate) ?? chips.value[0],
)

const month = computed(() => activeChip.value?.month ?? '')
</script>

<template>
  <div :class="$style.root">
    <p v-if="month" :class="$style.month">{{ month }}</p>

    <div :class="$style.row">
      <div
        ref="viewportRef"
        :class="$style.viewport"
        role="group"
        aria-label="Дни расписания"
      >
        <ul ref="trackRef" :class="$style.track">
          <li v-for="chip in chips" :key="chip.date" :class="$style.item">
            <button
              type="button"
              :class="$style.chip"
              :aria-pressed="chip.date === activeChip?.date"
              :aria-label="chip.label"
              @click="emit('select', chip.date)"
            >
              <span :class="$style.weekday" aria-hidden="true">{{ chip.weekday }}</span>
              <span :class="$style.day" aria-hidden="true">{{ chip.day }}</span>
            </button>
          </li>
        </ul>
      </div>

      <button
        v-if="isDesktop && hasOverflow"
        type="button"
        :class="$style.next"
        :disabled="!canScrollNext"
        aria-label="Следующие дни"
        @click="scrollByCard(1)"
      >
        <UIcon name="local:arrow-right" :class="$style.nextIcon" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(rem(12));
  width: 100%;
}

.month {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.row {
  display: flex;
  gap: rem(4);
  align-items: center;
  min-width: 0;
}

.viewport {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  margin-inline: calc(var(--fs-grid-margin) * -1);
  padding-inline: var(--fs-grid-margin);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @include from-desktop {
    margin-inline: 0;
    padding-inline: 0;
  }
}

.track {
  display: flex;
  gap: rem(4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: flex;
  scroll-snap-align: start;
}

.chip {
  display: inline-flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: rem(2);
  align-items: center;
  justify-content: center;
  width: rem(64);
  height: rem(64);
  margin: 0;
  padding: 0;
  border: rem(1) solid var(--fs-color-light);
  border-radius: var(--fs-radius-pill);
  color: var(--fs-color-black);
  background-color: var(--fs-color-white);
  cursor: pointer;
  appearance: none;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;

  @include from-desktop {
    width: rem(80);
    height: rem(80);
  }

  &[aria-pressed='true'] {
    border-color: transparent;
    background-color: var(--fs-color-light);
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (hover: hover) {
    &:not([aria-pressed='true']):hover {
      border-color: var(--fs-color-light-hover);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.weekday {
  @include fs-text-lg;
  color: var(--fs-color-gray);
}

.day {
  @include fs-text-md;
  color: var(--fs-color-black);
}

.next {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(80);
  height: rem(80);
  margin: 0;
  padding: 0;
  border: rem(1) solid var(--fs-color-light);
  border-radius: var(--fs-radius-pill);
  color: var(--fs-color-black);
  background-color: var(--fs-color-white);
  cursor: pointer;
  appearance: none;
  transition: background-color 0.2s ease;

  &:disabled {
    color: var(--fs-color-gray);
    cursor: not-allowed;
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (hover: hover) {
    &:not(:disabled):hover {
      background-color: var(--fs-color-light);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.nextIcon {
  width: rem(24);
  height: rem(24);
}
</style>
