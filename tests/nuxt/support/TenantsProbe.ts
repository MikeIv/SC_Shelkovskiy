import { defineComponent, h } from 'vue'
import { useTenantsPage } from '~/composables/api/useTenantsPage'

/** Пробник `useTenantsPage`: герой, блоки страницы, контакты и SEO. */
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
        'data-stats-title': page.value.stats?.title ?? '',
        'data-stat-value': page.value.stats?.items[0]?.value ?? '',
        'data-advantages-title': page.value.advantages?.title ?? '',
        'data-advantage-image': page.value.advantages?.items[0]?.imageSrc ?? '',
        'data-form-title': page.value.form?.title ?? '',
        'data-form-kind': page.value.form?.kind ?? '',
        'data-contact-title': page.value.contactCard?.title ?? '',
        'data-contact-phone': page.value.contactCard?.phoneHref ?? '',
        'data-contact-ext': page.value.contactCard?.phoneExt ?? '',
        'data-contact-email': page.value.contactCard?.emailHref ?? '',
        'data-presentation': page.value.contactCard?.file ?? '',
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
