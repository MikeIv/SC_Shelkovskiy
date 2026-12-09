<script setup lang="ts">
import { headerVariantForIntroBanner } from '#shared/utils/homeIntroBannerTheme'
import { siteNavItems, siteNavPatternDesktopSide, type SiteNavPath } from '~/utils/siteNav'

const route = useRoute()
const { bannerTheme } = useHomeIntroBannerTheme()

const headerOverlay = computed(() => Boolean(route.meta.headerOverlay))

const headerVariant = computed((): 'white' | 'black' => {
  const fromMeta = route.meta.headerVariant
  if (fromMeta === 'white' || fromMeta === 'black') {
    return fromMeta
  }

  if (route.path === '/' && headerOverlay.value) {
    return headerVariantForIntroBanner(bannerTheme.value)
  }

  return headerOverlay.value ? 'white' : 'black'
})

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

/** Только desktop: «Новости и акции» и «Мероприятия» зеркалят орнамент вправо; meta — override. */
const patternSideDesktop = computed<'left' | 'right' | null>(() => {
  const metaSide = route.meta.patternSideDesktop
  if (metaSide === 'left' || metaSide === 'right') {
    return metaSide
  }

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
    <UiCookieConsent />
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
  position: relative;
  z-index: 0;
  flex: 1 1 auto;
  padding-bottom: var(--fs-space-section);
}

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
  @include fs-focus-outline;
}
</style>
