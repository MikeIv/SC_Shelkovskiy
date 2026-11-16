<script setup lang="ts">
import { siteNavItems, siteNavPatternDesktopSide, type SiteNavPath } from '~/utils/siteNav'

const route = useRoute()

const headerOverlay = computed(() => Boolean(route.meta.headerOverlay))

/** Цвет шапки: meta перекрывает дефолт — под светлым первым экраном нужен чёрный. */
function resolveHeaderVariant(): 'white' | 'black' {
  const fromMeta = route.meta.headerVariant
  if (fromMeta === 'white' || fromMeta === 'black') {
    return fromMeta
  }

  return headerOverlay.value ? 'white' : 'black'
}

const headerVariant = computed(resolveHeaderVariant)

function isSiteNavPath(path: string): path is SiteNavPath {
  return siteNavItems.some((item) => item.to === path)
}

/** Слева на разделах каталога, справа на их карточках; meta.patternSide — override. */
const patternSide = computed<'left' | 'right' | null>(() => {
  const metaSide = route.meta.patternSide
  if (metaSide === 'left' || metaSide === 'right') {
    return metaSide
  }

  if (isSiteNavPath(route.path)) {
    return 'left'
  }

  const segments = route.path.split('/').filter(Boolean)
  const section = segments[0]

  if (segments.length === 2 && section && isSiteNavPath(`/${section}`)) {
    return 'right'
  }

  return null
})

/** Только desktop: «Новости и акции» и «Мероприятия» зеркалят орнамент вправо. */
const patternSideDesktop = computed<'left' | 'right' | null>(() => {
  const path = route.path

  return isSiteNavPath(path) ? (siteNavPatternDesktopSide[path] ?? null) : null
})
</script>

<template>
  <div :class="$style.root">
    <LayoutHeader :variant="headerVariant" :overlay="headerOverlay" />
    <main id="content" :class="$style.main" tabindex="-1">
      <div
        v-if="patternSide"
        :class="$style.patternFrame"
        :data-side="patternSide"
        :data-side-desktop="patternSideDesktop"
        aria-hidden="true"
      >
        <div :class="$style.pattern" />
      </div>
      <slot />
    </main>
    <LayoutFooter />
    <UiDemoDataNotice />
    <UiToastHost />
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.main {
  /* Свой контекст: орнамент с z-index -1 остаётся под контентом и над фоном. */
  position: relative;
  z-index: 0;
  flex: 1 1 auto;
  padding-bottom: var(--fs-space-section);
}

/* Орнамент разделов — у левого верхнего угла: половина узора уходит за вьюпорт
   (Figma: mob −194 / 374, tablet −333 / 725, desk −674 / 1348).
   Кадр клипует выход за край.
   Карточка (data-side=right): центр узора на правом крае, Desk 1001×999. */
.patternFrame {
  position: absolute;
  top: rem(-80);
  left: 0;
  z-index: -1;
  width: 100%;
  height: rem(400);
  overflow: hidden;
  pointer-events: none;

  @include from-tablet {
    top: rem(-100);
    height: rem(860);
  }

  @include from-desktop {
    top: rem(-160);
    height: rem(1400);
  }
}

.pattern {
  position: absolute;
  top: 0;
  left: rem(-194);
  width: rem(374);
  height: rem(373);
  background-color: var(--fs-color-ornament);
  mask: url('/images/home/categories/pattern.svg') center / contain no-repeat;

  @include from-tablet {
    left: rem(-333);
    width: rem(725);
    height: rem(723);
  }

  @include from-desktop {
    left: rem(-674);
    width: rem(1348);
    height: rem(1344);
  }
}

/* Desktop-зеркало: «Новости и акции» и «Мероприятия» держат орнамент у правого края,
   размер тот же, что у каталога слева (Figma 528:15024, 528:17460). */
.patternFrame[data-side-desktop='right'] .pattern {
  @include from-desktop {
    right: rem(-674);
    left: auto;
  }
}

.patternFrame[data-side='right'] .pattern {
  right: rem(-194);
  left: auto;

  @include from-tablet {
    right: 0;
    left: auto;
    transform: translateX(50%);
  }

  @include from-desktop {
    width: rem(1001);
    height: rem(999);
  }
}

.main:focus-visible {
  outline: rem(2) solid var(--fs-color-black);
  outline-offset: rem(2);
}
</style>
