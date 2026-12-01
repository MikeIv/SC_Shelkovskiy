import { defineComponent, h } from 'vue'
import { useParkingPage } from '~/composables/api/useParkingPage'

/** Пробник `useParkingPage`: герой, схема, абонементы, льготы и SEO. */
export const ParkingProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useParkingPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-hero-title': page.value.hero.title,
        'data-hero-description': page.value.hero.description,
        'data-hero-tariffs': page.value.hero.tariffs.map((tariff) => tariff.label).join(','),
        'data-rules-href': page.value.hero.rulesHref,
        'data-scheme-title': page.value.scheme?.title ?? '',
        'data-levels': page.value.scheme?.levels.map((level) => level.label).join(',') ?? '',
        'data-images': page.value.scheme?.levels.map((level) => level.image).join(',') ?? '',
        'data-media': String(page.value.mediaTexts.length),
        'data-tariffs-title': page.value.tariffs?.title ?? '',
        'data-steps-title': page.value.steps?.title ?? '',
        'data-steps': String(Boolean(page.value.steps)),
        'data-benefits': page.value.benefits.map((block) => block.title).join(','),
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
