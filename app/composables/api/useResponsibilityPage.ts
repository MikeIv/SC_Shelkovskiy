import type { ApiEnvelope } from '#shared/types/api'
import type {
  PageAwardsBlock,
  PageData,
  PageFeaturesBlock,
  PageHeroBlock,
  PageTabsPointsBlock,
} from '#shared/types/page'
import { responsibilityPageApi, responsibilityPageTitle } from '~/data/responsibilityPage'

/** Что читает страница «Социальная ответственность»: герой, принципы, инициативы и SEO. */
export type ResponsibilityPageView = {
  title: string
  hero: PageHeroBlock | null
  features: PageFeaturesBlock | null
  tabsPoints: PageTabsPointsBlock | null
  awards: PageAwardsBlock | null
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Социальная ответственность»: `GET /api/pages/responsibility` (блоки `hero`,
 * `features`, `tabs_points`, `awards`). Ошибочный ответ подменяется моком страницы
 * (`useApiData`); награды приходят блоком, отдельный `GET /awards` секции больше не нужен.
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
    hero: api.hero,
    features: api.features,
    tabsPoints: api.tabsPoints,
    awards: api.awards,
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}
