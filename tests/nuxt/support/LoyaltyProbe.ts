import { defineComponent, h } from 'vue'
import { useLoyaltyPage } from '~/composables/api/useLoyaltyPage'

/** Пробник `useLoyaltyPage`: заголовок, первый блок «Скоро!» и SEO. */
export const LoyaltyProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useLoyaltyPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-hero-title': page.value.hero.title,
        'data-hero-description': page.value.hero.description,
        'data-hero-image': page.value.hero.imageSrc,
        'data-hero-image-mobile': page.value.hero.imageSrcMobile,
        'data-cta-label': page.value.hero.ctaLabel,
        'data-cta-to': page.value.hero.ctaTo,
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
