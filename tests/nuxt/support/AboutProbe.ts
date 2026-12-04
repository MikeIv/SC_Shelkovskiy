import { defineComponent, h } from 'vue'
import { useAboutPage } from '~/composables/api/useAboutPage'

/** Пробник `useAboutPage`: секции страницы, лента брендов и карточки лояльности. */
export const AboutProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useAboutPage()

    return () =>
      h('div', {
        'data-hero': `${page.value.hero.title}|${page.value.hero.imageSrc}`,
        'data-hero-mobile': page.value.hero.imageSrcMobile,
        'data-lead': `${page.value.lead.title}|${page.value.lead.html}`,
        'data-design': `${page.value.design.title}|${page.value.design.stats.map((item) => item.value).join(',')}|${page.value.design.videoPosterSrc}`,
        'data-video': page.value.design.videoSrc,
        'data-features': `${page.value.features.title}|${page.value.features.items.map((item) => item.title).join(',')}`,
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
