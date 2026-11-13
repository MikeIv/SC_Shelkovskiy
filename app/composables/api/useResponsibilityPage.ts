import type { ApiEnvelope } from '#shared/types/api'
import type { PageAwardsBlock, PageData } from '#shared/types/page'
import { responsibilityPageApi, responsibilityPageTitle } from '~/data/responsibilityPage'

/** Что читает страница «Социальная ответственность»: заголовок, блок наград и SEO. */
export type ResponsibilityPageView = {
  title: string
  awards: PageAwardsBlock | null
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Социальная ответственность»: `GET /api/pages/responsibility`.
 * Награды приходят блоком `awards` вместе со страницей, поэтому отдельный `GET /awards`
 * секции больше не нужен. Ошибочный ответ подменяется моком `responsibilityPage` (`useApiData`).
 */
export function useResponsibilityPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/responsibility', () => ({
    data: responsibilityPageApi,
  }))

  const page = computed(() => resolveResponsibilityPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveResponsibilityPage(api: PageData): ResponsibilityPageView {
  const title = api.title || responsibilityPageTitle

  return {
    title,
    awards: api.awards,
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}
