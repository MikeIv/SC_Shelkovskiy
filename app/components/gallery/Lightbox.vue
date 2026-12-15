<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    open: boolean
    images: string[]
    alt: string
    /** Набор ещё догружается: счётчик и стрелки раньше времени не показываем. */
    pending?: boolean
    /** `sheet` — белое полотно галереи; `overlay` — затемнение страницы и закрытие по клику вне кадра. */
    variant?: 'sheet' | 'overlay'
  }>(),
  { pending: false, variant: 'sheet' },
)

const emit = defineEmits<{
  close: []
}>()

const rootRef = ref<HTMLElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
const currentIndex = ref(0)
const titleId = useId()

const total = computed(() => props.images.length)
const currentImage = computed(() => props.images[currentIndex.value] ?? '')
const canNavigate = computed(() => total.value > 1)
const navDisabled = computed(() => props.pending || !canNavigate.value)

/** Один кадр листать некуда: стрелки и счётчик прячем, чтобы кадр оставался во всю ширину. */
const showNav = computed(() => props.pending || canNavigate.value)

/** В `overlay` кадр стоит на затемнении: стрелки и счётчик по нему и красим в белый. */
const arrowVariant = computed<'light' | 'black'>(() =>
  props.variant === 'overlay' ? 'light' : 'black',
)

const { lockScroll, unlockScroll } = useScrollLock()

useDialogFocus({
  open: () => props.open,
  container: rootRef,
  initialFocus: closeRef,
})

function close(): void {
  emit('close')
}

/** В `overlay` кадр лежит на затемнении: клик мимо фото и кнопок — это клик по затемнению. */
function onSurfaceClick(event: MouseEvent): void {
  if (props.variant !== 'overlay') {
    return
  }

  const target = event.target instanceof Element ? event.target : null

  if (target?.closest('img, button')) {
    return
  }

  close()
}

function goTo(index: number): void {
  if (!total.value) {
    return
  }

  currentIndex.value = ((index % total.value) + total.value) % total.value
}

function goPrev(): void {
  goTo(currentIndex.value - 1)
}

function goNext(): void {
  goTo(currentIndex.value + 1)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }

  /** Пока набор догружается, стрелки клавиатуры ведут себя как кнопки: не листаем. */
  if (props.pending || !canNavigate.value) {
    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goPrev()
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    goNext()
  }
}

function bindKeydown(bind: boolean): void {
  if (!import.meta.client) {
    return
  }

  if (bind) {
    document.addEventListener('keydown', onKeydown)
    return
  }

  document.removeEventListener('keydown', onKeydown)
}

/**
 * Возврат фокуса держит `useDialogFocus`, разблокировку страницы — `after-leave`: на закрытии
 * здесь снимаем только слушатель, иначе кадр дёргается под ещё не погасшим затемнением.
 */
watch(
  () => props.open,
  (isOpen) => {
    if (!import.meta.client) {
      return
    }

    bindKeydown(false)

    if (!isOpen) {
      return
    }

    currentIndex.value = 0
    lockScroll()
    bindKeydown(true)
  },
)

onBeforeUnmount(() => {
  bindKeydown(false)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      :enter-active-class="$style.enterActive"
      :leave-active-class="$style.leaveActive"
      :enter-from-class="$style.enterFrom"
      :leave-to-class="$style.leaveTo"
      @after-leave="unlockScroll"
    >
      <div
        v-if="open"
        ref="rootRef"
        :class="$style.root"
        :data-variant="variant"
        role="dialog"
        aria-modal="true"
        :aria-busy="pending ? 'true' : undefined"
        :aria-labelledby="titleId"
        @click="onSurfaceClick"
      >
        <h2 :id="titleId" :class="$style.srOnly">
          Просмотр фото
        </h2>

        <button
          ref="closeRef"
          :class="$style.close"
          type="button"
          aria-label="Закрыть"
          @click="close"
        >
          <UIcon name="local:cross" :class="$style.closeIcon" aria-hidden="true" />
        </button>

        <div :class="$style.stage">
          <UiButtonArrow
            v-if="showNav"
            :class="$style.arrowSide"
            direction="left"
            :variant="arrowVariant"
            :disabled="navDisabled"
            @click="goPrev"
          >
            Предыдущее фото
          </UiButtonArrow>

          <div :class="$style.frame">
            <img
              v-if="currentImage"
              :key="`${currentImage}-${currentIndex}`"
              :class="$style.image"
              :src="currentImage"
              :alt="alt"
              width="1146"
              height="764"
              decoding="async"
            >
          </div>

          <UiButtonArrow
            v-if="showNav"
            :class="$style.arrowSide"
            direction="right"
            :variant="arrowVariant"
            :disabled="navDisabled"
            @click="goNext"
          >
            Следующее фото
          </UiButtonArrow>
        </div>

        <div
          v-if="showNav"
          :class="$style.nav"
        >
          <UiButtonArrow
            :class="$style.arrowNav"
            direction="left"
            :variant="arrowVariant"
            :disabled="navDisabled"
            @click="goPrev"
          >
            Предыдущее фото
          </UiButtonArrow>

          <p
            v-if="total && !pending"
            :class="$style.counter"
            aria-live="polite"
          >
            <span>{{ currentIndex + 1 }}</span>
            <span :class="$style.counterTotal">/{{ total }}</span>
          </p>

          <UiButtonArrow
            :class="$style.arrowNav"
            direction="right"
            :variant="arrowVariant"
            :disabled="navDisabled"
            @click="goNext"
          >
            Следующее фото
          </UiButtonArrow>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  --fs-lightbox-fg: var(--fs-color-black);

  position: fixed;
  inset: 0;
  z-index: z('modal');
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: rem(20) 0;
  background-color: var(--fs-color-white);

  @include from-desktop {
    gap: var(--fs-space-4);
    padding: var(--fs-space-5);
  }

  &[data-variant='overlay'] {
    --fs-lightbox-fg: var(--fs-color-white);

    background-color: color-mix(in srgb, var(--fs-color-black) 55%, transparent);
  }
}

.close {
  position: absolute;
  top: rem(20);
  right: var(--fs-grid-margin);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--fs-lightbox-fg);
  background-color: transparent;
  cursor: pointer;
  appearance: none;
  transition: color 0.2s ease;

  @include from-tablet {
    top: rem(24);
  }

  @include from-desktop {
    top: rem(28);
    right: rem(28);
  }

  &:focus-visible {
    border-radius: rem(2);
    @include fs-focus-outline(var(--fs-lightbox-fg));
  }

  @media (hover: hover) {
    &:hover {
      color: var(--fs-color-beige);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.closeIcon {
  width: rem(24);
  height: rem(24);
}

.stage {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: rem(1840);
  min-height: 0;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.arrowSide {
  display: none;

  @include from-desktop {
    display: inline-flex;
  }
}

.arrowNav {
  @include from-desktop {
    display: none;
  }
}

.frame {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  max-height: 100%;

  @include from-desktop {
    max-height: calc(100vh - rem(200));
  }
}

.image {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: inherit;
  transition: transform 0.24s ease;
  object-fit: contain;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.nav {
  display: flex;
  flex-shrink: 0;
  gap: var(--fs-space-2);
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-inline: var(--fs-grid-margin);

  @include from-desktop {
    justify-content: center;
    padding-inline: 0;
  }
}

.counter {
  display: flex;
  gap: rem(4);
  align-items: center;
  margin: 0;
  @include fs-h4;
  color: var(--fs-lightbox-fg);
}

.counterTotal {
  color: var(--fs-color-gray);
}

.srOnly {
  @include fs-visually-hidden;
}

.enterActive,
.leaveActive {
  transition: opacity 0.24s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.leaveActive {
  pointer-events: none;
}

.enterFrom,
.leaveTo {
  opacity: 0;

  .image {
    transform: scale(0.94);
  }
}
</style>
