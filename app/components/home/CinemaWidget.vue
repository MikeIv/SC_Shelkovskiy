<script setup lang="ts">
import type { AfishaWidgetInstance } from '#shared/types/afishaWidget'

/**
 * Встроенное расписание кинотеатра ТРЦ от Афиши.
 *
 * Раздел показывает его, когда API не отдал карточки: сбой, 5xx, пустой прокат. Iframe
 * тяжёлый, поэтому подключаем его лениво — SDK и виджет ставятся, когда раздел подходит
 * к экрану. Пока виджет не готов, место под него занято скелетоном: контент ниже
 * не прыгает. Если SDK не поднялся, сообщаем наверх — раздел вернётся к заглушкам.
 */

/** Запас вьюпорта до раздела: SDK успевает загрузиться к подходу к экрану. */
const MOUNT_MARGIN = '400px'

/** Сколько полос-сеансов рисует скелетон. */
const SKELETON_CHIPS = 4

const emit = defineEmits<{ failed: [] }>()

const containerRef = ref<HTMLElement | null>(null)

/** Виджет отрисован: только тогда убираем скелетон с места под iframe. */
const isReady = ref(false)

const { mountPlaceWidget } = useAfishaWidget()

let observer: IntersectionObserver | null = null
let widget: AfishaWidgetInstance | undefined
/** Раздел размонтировали раньше, чем ответил SDK: iframe снимаем сразу после подключения. */
let disposed = false

async function mountWidget(container: HTMLElement) {
  const instance = await mountPlaceWidget(container)

  if (disposed) {
    void instance?.destroy?.()

    return
  }

  if (!instance) {
    emit('failed')

    return
  }

  widget = instance
  isReady.value = true
}

function stopObserver() {
  observer?.disconnect()
  observer = null
}

onMounted(() => {
  const container = containerRef.value
  if (!container) return

  if (typeof IntersectionObserver === 'undefined') {
    void mountWidget(container)

    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return

      stopObserver()
      void mountWidget(container)
    },
    { rootMargin: MOUNT_MARGIN },
  )

  observer.observe(container)
})

onBeforeUnmount(() => {
  disposed = true
  stopObserver()
  void widget?.destroy?.()
})
</script>

<template>
  <div :class="$style.root">
    <div ref="containerRef" :class="$style.widget" />

    <div v-if="!isReady" :class="$style.skeleton" aria-hidden="true">
      <span :class="[$style.bone, $style.poster]" />
      <span :class="[$style.bone, $style.title]" />
      <span :class="[$style.bone, $style.meta]" />
      <span :class="[$style.bone, $style.text]" />

      <div :class="$style.chips">
        <span v-for="chip in SKELETON_CHIPS" :key="chip" :class="[$style.bone, $style.chip]" />
      </div>
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  width: 100%;
  /* Место под iframe Афиши: высота её inline-виджета. */
  min-height: rem(680);
}

.widget {
  width: 100%;
  min-height: rem(680);
}

.skeleton {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
  padding: var(--fs-space-3);
  border-radius: var(--fs-radius-2xl);
  background-color: var(--fs-color-light);
  overflow: clip;
}

.bone {
  display: block;
  flex-shrink: 0;
  border-radius: var(--fs-radius-md);
  background-color: var(--fs-color-white);
  animation: skeleton-pulse 1.6s ease-in-out infinite;
}

.poster {
  width: rem(240);
  height: rem(140);
  border-radius: var(--fs-radius-lg);

  @include from-tablet {
    width: rem(360);
    height: rem(200);
  }
}

.title {
  width: min(rem(420), 80%);
  height: rem(28);
  margin-top: var(--fs-space-2);
}

.meta {
  width: min(rem(280), 60%);
  height: rem(16);
}

.text {
  width: min(rem(320), 70%);
  height: rem(16);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-1);
  margin-top: var(--fs-space-2);
}

.chip {
  width: rem(64);
  height: rem(32);
  border-radius: var(--fs-radius-pill);
}

@keyframes skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.45;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bone {
    animation: none;
  }
}
</style>
