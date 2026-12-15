<script setup lang="ts">
import type { HomeShopCategory } from '#shared/types/home'

/** Совпадает с `from-desktop` (`variables/resolutions.scss`). */
const DESKTOP_MQ = '(min-width: 1280px)'
const REDUCED_MOTION_MQ = '(prefers-reduced-motion: reduce)'
/** 1,5–2,5 с по замечанию дизайнера. */
const CYCLE_MS = 2000

const props = withDefaults(
  defineProps<{
    items: HomeShopCategory[]
    buttonLabel?: string
    buttonTo?: string
  }>(),
  {
    buttonLabel: 'Все магазины',
    buttonTo: '/shops',
  },
)

const rootRef = ref<HTMLElement | null>(null)
const activeIndex = ref(0)
const mediaSrc = useMediaSrc()
const revealed = ref<number[]>([0])
const isDesktop = ref(false)
const prefersReducedMotion = ref(false)
const pageHidden = ref(false)
const inView = ref(true)

const activeItem = computed(() => props.items[activeIndex.value])
const canAutoplay = computed(
  () =>
    !isDesktop.value
    && !prefersReducedMotion.value
    && !pageHidden.value
    && inView.value
    && props.items.length > 1,
)

let cycleTimer: ReturnType<typeof setInterval> | null = null
let desktopMedia: MediaQueryList | null = null
let reducedMotionMedia: MediaQueryList | null = null
let viewObserver: IntersectionObserver | null = null

function isRevealed(index: number) {
  return revealed.value.includes(index)
}

function setActive(index: number) {
  activeIndex.value = index
  if (!revealed.value.includes(index)) {
    revealed.value = [...revealed.value, index]
  }
}

function stopAutoplay() {
  if (cycleTimer === null) {
    return
  }

  clearInterval(cycleTimer)
  cycleTimer = null
}

function startAutoplay() {
  stopAutoplay()

  if (!canAutoplay.value) {
    return
  }

  cycleTimer = setInterval(() => {
    setActive((activeIndex.value + 1) % props.items.length)
  }, CYCLE_MS)
}

/** Hover/focus — только desktop; на моб/планшете крутит автоплей. */
function onCategoryEnter(index: number) {
  if (!isDesktop.value) {
    return
  }

  setActive(index)
}

function onRootLeave() {
  if (!isDesktop.value) {
    return
  }

  setActive(0)
}

/** Клик: выбор категории; на моб/планшете — перезапуск цикла с выбранной. */
function onCategorySelect(index: number) {
  setActive(index)

  if (canAutoplay.value) {
    startAutoplay()
  }
}

function onDesktopChange(event: MediaQueryListEvent) {
  isDesktop.value = event.matches
  startAutoplay()
}

function onReducedMotionChange(event: MediaQueryListEvent) {
  prefersReducedMotion.value = event.matches
  startAutoplay()
}

function onVisibilityChange() {
  pageHidden.value = document.hidden
  startAutoplay()
}

onMounted(() => {
  desktopMedia = window.matchMedia(DESKTOP_MQ)
  isDesktop.value = desktopMedia.matches
  desktopMedia.addEventListener('change', onDesktopChange)

  reducedMotionMedia = window.matchMedia(REDUCED_MOTION_MQ)
  prefersReducedMotion.value = reducedMotionMedia.matches
  reducedMotionMedia.addEventListener('change', onReducedMotionChange)

  pageHidden.value = document.hidden
  document.addEventListener('visibilitychange', onVisibilityChange)

  if (rootRef.value) {
    viewObserver = new IntersectionObserver(
      ([entry]) => {
        inView.value = entry?.isIntersecting ?? false
        startAutoplay()
      },
      { threshold: 0.2 },
    )
    viewObserver.observe(rootRef.value)
  }

  startAutoplay()
})

onUnmounted(() => {
  stopAutoplay()
  viewObserver?.disconnect()
  desktopMedia?.removeEventListener('change', onDesktopChange)
  reducedMotionMedia?.removeEventListener('change', onReducedMotionChange)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <div
    ref="rootRef"
    :class="$style.root"
    @mouseleave="onRootLeave"
  >
    <div
      :class="$style.pattern"
      aria-hidden="true"
    />

    <div :class="$style.images" aria-hidden="true">
      <div :class="[$style.frame, $style.frameLeft]">
        <template v-for="(item, index) in items" :key="`${item.id}-left`">
          <img
            v-if="isRevealed(index)"
            :src="mediaSrc(item.leftImageSrc, 534)"
            alt=""
            :class="[
              $style.image,
              item.leftImageCrop === 'wide' && $style.imageWide,
              activeIndex === index && $style.imageVisible,
            ]"
            width="267"
            height="321"
            loading="lazy"
            decoding="async"
          >
        </template>
      </div>

      <div :class="[$style.frame, $style.frameRight]">
        <template v-for="(item, index) in items" :key="`${item.id}-right`">
          <img
            v-if="isRevealed(index)"
            :src="mediaSrc(item.rightImageSrc, 644)"
            alt=""
            :class="[
              $style.image,
              activeIndex === index && $style.imageVisible,
            ]"
            width="322"
            height="344"
            loading="lazy"
            decoding="async"
          >
        </template>
      </div>
    </div>

    <div :class="$style.nav">
      <ul :class="$style.list">
        <li
          v-for="(item, index) in items"
          :key="item.id"
          :class="$style.item"
        >
          <NuxtLink
            v-if="item.to"
            :to="item.to"
            :class="[
              $style.category,
              activeIndex === index && $style.categoryActive,
            ]"
            @mouseenter="onCategoryEnter(index)"
            @focus="onCategoryEnter(index)"
          >
            {{ item.title }}
          </NuxtLink>
          <button
            v-else
            type="button"
            :class="[
              $style.category,
              activeIndex === index && $style.categoryActive,
            ]"
            :aria-pressed="activeIndex === index"
            @mouseenter="onCategoryEnter(index)"
            @focus="onCategoryEnter(index)"
            @click="onCategorySelect(index)"
          >
            {{ item.title }}
          </button>
        </li>
      </ul>

      <UiButton :class="$style.action" :to="buttonTo">
        {{ buttonLabel }}
      </UiButton>
    </div>

    <span :class="$style.srOnly" aria-live="polite">
      {{ activeItem?.title }}
    </span>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

$shop-category-ease: cubic-bezier(0.33, 1, 0.18, 1);
$shop-category-duration: 0.55s;
$shop-category-left-width: 267;
$shop-category-left-height: 321;
$shop-category-right-width: 322;
$shop-category-right-height: 344;
$shop-category-mob-left-width: 138;
$shop-category-mob-right-width: 175;
$shop-category-mob-right-height: 187;
$shop-category-mob-flow-gap: 28;

$shop-category-left-inset: rem(586.5 + $shop-category-left-width * 0.5);
$shop-category-right-inset: rem(583 + $shop-category-right-width * 0.5);
$shop-category-right-bottom: 47;
$shop-category-pattern-desktop: 1220;
$shop-category-pattern-offset: rem(
  ($shop-category-pattern-desktop - $shop-category-right-width) * 0.5
);
$shop-category-pattern-bottom: $shop-category-right-bottom + ($shop-category-right-height - $shop-category-pattern-desktop) * 0.5;

.root {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  @include from-tablet {
    justify-content: center;
    min-height: rem(600);
  }

  @include from-desktop {
    min-height: rem(618);
  }
}

.pattern {
  position: absolute;
  right: rem(-100);
  bottom: rem(-95);
  z-index: -1;
  width: rem(374);
  height: rem(373);
  background-color: var(--fs-color-ornament);
  pointer-events: none;
  mask: url('/images/home/categories/pattern.svg') center / contain no-repeat;

  @include from-desktop {
    right: calc(max(0px, 50% - #{$shop-category-right-inset}) - #{$shop-category-pattern-offset});
    bottom: rem($shop-category-pattern-bottom);
    width: rem($shop-category-pattern-desktop);
    height: rem($shop-category-pattern-desktop);
  }
}

.images {
  display: contents;

  @include from-tablet {
    position: absolute;
    inset: 0;
    z-index: z('default');
    display: block;
    pointer-events: none;
  }
}

.frame {
  position: relative;
  overflow: hidden;
}

.frameLeft {
  position: relative;
  flex-shrink: 0;
  order: 1;
  width: rem($shop-category-mob-left-width);
  height: rem(166);
  border-radius: var(--fs-radius-2xl);
  margin-block-end: rem($shop-category-mob-flow-gap);

  @include from-tablet {
    position: absolute;
    top: 0;
    left: 0;
    order: unset;
    width: rem(190);
    height: rem(229);
    margin: 0;
  }

  @include from-desktop {
    left: max(0px, calc(50% - #{$shop-category-left-inset}));
    width: rem($shop-category-left-width);
    height: rem($shop-category-left-height);
    border-radius: var(--fs-radius-3xl);
  }
}

.frameRight {
  position: relative;
  flex-shrink: 0;
  order: 3;
  width: rem($shop-category-mob-right-width);
  height: rem($shop-category-mob-right-height);
  border-radius: 50%;
  margin-block-start: rem($shop-category-mob-flow-gap);

  @include from-tablet {
    position: absolute;
    right: 0;
    bottom: 0;
    order: unset;
    width: rem(223);
    height: rem(238);
    margin: 0;
  }

  @include from-desktop {
    right: max(0px, calc(50% - #{$shop-category-right-inset}));
    bottom: rem($shop-category-right-bottom);
    width: rem($shop-category-right-width);
    height: rem($shop-category-right-height);
  }
}

.image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity $shop-category-duration $shop-category-ease;
  object-fit: cover;
  object-position: center;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.imageWide {
  width: 180%;
  max-width: none;
  margin-left: -80%;
}

.imageVisible {
  opacity: 1;
}

.nav {
  position: relative;
  z-index: z('default');
  @include fs-stack(rem(28));
  align-items: center;
  order: 2;
  width: 100%;

  @include from-tablet {
    order: unset;
  }

  @include from-desktop {
    gap: var(--fs-space-5);
    width: auto;
  }
}

.list {
  @include fs-stack(rem(28));
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.item {
  min-width: 0;
}

.category {
  margin: 0;
  padding: 0;
  border: 0;
  @include fs-h2;
  color: var(--fs-color-gray);
  text-decoration: none;
  white-space: nowrap;
  background: none;
  cursor: pointer;
  appearance: none;
  transition: color $shop-category-duration $shop-category-ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &:focus-visible {
    @include fs-focus-outline($offset: rem(4));
  }
}

.categoryActive {
  color: var(--fs-color-black);
}

.action {
  flex-shrink: 0;
}

.srOnly {
  position: absolute;
  width: rem(1);
  height: rem(1);
  margin: rem(-1);
  padding: 0;
  border: 0;
  white-space: nowrap;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
