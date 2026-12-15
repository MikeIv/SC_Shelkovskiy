<script setup lang="ts">
import type { SubscribePopupContent } from '#shared/types/subscribePopup'

const props = defineProps<{
  open: boolean
  content: SubscribePopupContent
}>()

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()
const dialogRef = ref<HTMLElement | null>(null)

const { setScrollLock } = useScrollLock()

let previousFocus: HTMLElement | null = null

function close(): void {
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

function bindKeydown(bind: boolean): void {
  if (!import.meta.client) {
    return
  }

  document.removeEventListener('keydown', onKeydown)

  if (bind) {
    document.addEventListener('keydown', onKeydown)
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (!import.meta.client) {
      return
    }

    bindKeydown(isOpen)
    setScrollLock(isOpen)

    if (!isOpen) {
      previousFocus?.focus()
      previousFocus = null
      return
    }

    previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    /** Фокус на диалог, а не на крестик: при автооткрытии кольцо на кнопке читается как рамка. */
    dialogRef.value?.focus({ preventScroll: true })
  },
)

onBeforeUnmount(() => {
  bindKeydown(false)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      :class="$style.root"
    >
      <div
        :class="$style.backdrop"
        aria-hidden="true"
        @click="close"
      />

      <div
        ref="dialogRef"
        :class="$style.dialog"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        :aria-labelledby="titleId"
      >
        <div :class="$style.panel">
          <button
            :class="$style.close"
            type="button"
            aria-label="Закрыть"
            @click="close"
          >
            <UIcon
              name="local:cross"
              :class="$style.closeIcon"
              aria-hidden="true"
            />
          </button>

          <div :class="$style.copy">
            <h2
              :id="titleId"
              :class="$style.title"
            >
              {{ content.title }}
            </h2>
            <p :class="$style.description">
              {{ content.description }}
            </p>
          </div>

          <UiButton
            :class="$style.cta"
            :href="content.ctaHref"
          >
            {{ content.ctaLabel }}
          </UiButton>
        </div>

        <div :class="$style.media">
          <img
            :class="$style.image"
            :src="content.imageSrc"
            :alt="content.imageAlt"
            width="619"
            height="306"
            decoding="async"
          >
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: fixed;
  inset: 0;
  z-index: z('modal');
  display: grid;
  place-items: center;
  padding: var(--fs-space-3) var(--fs-grid-margin);
  overflow: auto;
  overscroll-behavior: contain;
}

.backdrop {
  position: fixed;
  inset: 0;
  background-color: color-mix(in srgb, var(--fs-color-black) 55%, transparent);
}

.dialog {
  position: relative;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  width: min(100%, #{rem(643)});
  margin-block: auto;

  &:focus {
    outline: none;
  }
}

.panel,
.media {
  position: relative;
  width: 100%;
  border-radius: var(--fs-radius-3xl);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-tablet {
    border-radius: var(--fs-radius-4xl);
  }
}

.panel {
  @include fs-stack(var(--fs-space-3));
  align-items: center;
  padding: var(--fs-space-5);

  @include from-tablet {
    padding: rem(56);
  }
}

.media {
  padding: rem(12);
}

.copy {
  @include fs-stack();
  align-items: center;
  width: 100%;
}

.title {
  @include fs-h2;
  margin: 0;
  text-align: center;
  overflow-wrap: break-word;
}

.description {
  max-width: rem(412);
  margin: 0;
  @include fs-text-lg;
  text-align: center;
  overflow-wrap: break-word;
}

.cta {
  width: 100%;

  @include from-tablet {
    width: auto;
  }
}

.close {
  position: absolute;
  top: var(--fs-space-2);
  right: var(--fs-space-2);
  z-index: z('default');
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--fs-color-black);
  background-color: transparent;
  cursor: pointer;
  appearance: none;

  @include from-tablet {
    top: rem(32);
    right: rem(32);
    width: rem(24);
    height: rem(24);
  }

  &:focus-visible {
    border-radius: rem(2);
    @include fs-focus-outline;
  }
}

.closeIcon {
  display: block;
  width: rem(24);
  height: rem(24);
}

.image {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 619 / 306;
  border-radius: var(--fs-radius-2xl);
  object-fit: cover;
  object-position: center;

  @include from-tablet {
    border-radius: var(--fs-radius-4xl);
  }
}
</style>
