import { defineComponent, h } from 'vue'
import { useResponsibilityPage } from '~/composables/api/useResponsibilityPage'

/** Пробник `useResponsibilityPage`: заголовок, блок наград и SEO. */
export const ResponsibilityProbe = defineComponent({
  async setup() {
    clearNuxtData()
    const { page, error } = await useResponsibilityPage()

    return () =>
      h('div', {
        'data-title': page.value.title,
        'data-awards-title': page.value.awards?.title ?? '',
        'data-awards': String(page.value.awards?.items.length ?? 0),
        'data-first': page.value.awards?.items[0]?.title ?? '',
        'data-seo-title': page.value.seoTitle,
        'data-error': String(error.value != null),
      })
  },
})
