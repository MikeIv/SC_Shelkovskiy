import { defineComponent, h } from 'vue'
import { useGiftCardsPage } from '~/composables/api/useGiftCardsPage'

/** Пробник `useGiftCardsPage`: герой, преимущества, шаги, вопросы и SEO. */
export const GiftCardsProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useGiftCardsPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-hero-title': page.value.hero.title,
        'data-hero-image': page.value.hero.imageSrc,
        'data-features-title': page.value.features?.title ?? '',
        'data-features': String(page.value.features?.items.length ?? 0),
        'data-features-image': page.value.features?.imageSrc ?? '',
        'data-how-title': page.value.how?.title ?? '',
        'data-steps': String(page.value.how?.steps.length ?? 0),
        'data-faq-title': page.value.faq?.title ?? '',
        'data-faq': String(page.value.faq?.items.length ?? 0),
        'data-answer': page.value.faq?.items[0]?.answer ?? '',
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
