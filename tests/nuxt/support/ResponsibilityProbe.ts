import { defineComponent, h } from 'vue'
import { useResponsibilityPage } from '~/composables/api/useResponsibilityPage'

/** Пробник `useResponsibilityPage`: герой, принципы, инициативы, награды и SEO. */
export const ResponsibilityProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useResponsibilityPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-hero-title': page.value.hero.title,
        'data-hero-image': page.value.hero.imageSrc,
        'data-hero-mobile': page.value.hero.imageSrcMobile,
        'data-hero-alt': page.value.hero.imageAlt,
        'data-features-title': page.value.features?.title ?? '',
        'data-features': String(page.value.features?.items.length ?? 0),
        'data-tabs-title': page.value.tabsPoints?.title ?? '',
        'data-tabs': String(page.value.tabsPoints?.items.length ?? 0),
        'data-awards-title': page.value.awards?.title ?? '',
        'data-awards': String(page.value.awards?.items.length ?? 0),
        'data-first': page.value.awards?.items[0]?.title ?? '',
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
