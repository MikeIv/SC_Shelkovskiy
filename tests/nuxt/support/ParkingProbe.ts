import { defineComponent, h } from 'vue'
import { useParkingPage } from '~/composables/api/useParkingPage'

/** Пробник `useParkingPage`: схема уровней, блоки «картинка и текст» и SEO. */
export const ParkingProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useParkingPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-scheme-title': page.value.scheme?.title ?? '',
        'data-levels': page.value.scheme?.levels.map((level) => level.label).join(',') ?? '',
        'data-images': page.value.scheme?.levels.map((level) => level.image).join(',') ?? '',
        'data-media': String(page.value.mediaTexts.length),
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
