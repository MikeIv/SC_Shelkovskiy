import { defineComponent, h } from 'vue'
import { useTenantsPage } from '~/composables/api/useTenantsPage'

/** Пробник `useTenantsPage`: заголовок, герой и SEO. */
export const TenantsProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useTenantsPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-hero-title': page.value.hero.title,
        'data-hero-description': page.value.hero.description,
        'data-hero-image': page.value.hero.imageSrc,
        'data-hero-alt': page.value.hero.imageAlt,
        'data-cta-label': page.value.hero.ctaLabel,
        'data-cta-to': page.value.hero.ctaTo,
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
