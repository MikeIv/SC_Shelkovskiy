<script setup lang="ts">
import type { CinemaScheduleDay } from '#shared/types/cinemaDetail'

defineProps<{
  days: CinemaScheduleDay[]
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="cinema-schedule-title">
    <h2 id="cinema-schedule-title" :class="$style.title">Расписание</h2>

    <ul v-if="days.length" :class="$style.list">
      <li v-for="day in days" :key="day.date || day.title" :class="$style.row">
        <div :class="$style.date">
          <p :class="$style.dateTitle">{{ day.title }}</p>
          <p v-if="day.subtitle" :class="$style.dateSubtitle">{{ day.subtitle }}</p>
        </div>

        <div :class="$style.formats">
          <div
            v-for="group in day.groups"
            :key="group.label"
            :class="$style.group"
          >
            <p :class="$style.groupLabel">{{ group.label }}</p>
            <ul :class="$style.times">
              <li v-for="time in group.times" :key="time">
                <span :class="$style.time">{{ time }}</span>
              </li>
            </ul>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-3));
  width: 100%;
}

.title {
  margin: 0;
  @include fs-h1;
  color: var(--fs-color-black);
}

.list {
  @include fs-stack(var(--fs-space-5));
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: grid;
  gap: var(--fs-space-3);
  align-items: start;

  @include from-tablet {
    grid-template-columns: rem(200) minmax(0, 1fr);
    gap: var(--fs-space-3);
  }
}

.date {
  @include fs-stack(var(--fs-space-1));
}

.dateTitle {
  margin: 0;
  @include fs-h3;
  color: var(--fs-color-black);
}

.dateSubtitle {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-gray);
}

.formats {
  @include fs-stack(var(--fs-space-3));
  min-width: 0;
}

.group {
  @include fs-stack(rem(12));
}

.groupLabel {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-black);
}

.times {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.time {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--fs-space-1) var(--fs-space-2);
  border-radius: var(--fs-radius-pill);
  @include fs-text-lg;
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);
}
</style>