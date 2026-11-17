import { defineComponent, h } from 'vue'
import { useAboutPage } from '~/composables/api/useAboutPage'

/** Пробник `useAboutPage`: лид, строки бегущей строки и карточки лояльности. */
export const AboutProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useAboutPage()

    return () =>
      h('div', {
        'data-lead': `${page.value.lead.title}|${page.value.lead.html}`,
        'data-brands': page.value.brands
          .flatMap((row) => row.items.map((item) => item.name))
          .join(','),
        'data-brands-demo': String(page.value.brandsDemo),
        'data-promo': page.value.promo.map((card) => `${card.title}:${card.variant}`).join(','),
        'data-promo-links': page.value.promo.map((card) => card.buttonLabel).join(','),
        'data-promo-demo': String(page.value.promoDemo),
        'data-error': String(error.value != null),
      })
  },
})
