import type { ApiEnvelope } from '#shared/types/api'
import type {
  PageAwardsBlock,
  PageData,
  PageFeaturesBlock,
  PageHeroBlock,
  PageTabsPointsBlock,
} from '#shared/types/page'
import { resolveAlt } from '#shared/utils/resolveAlt'
import { resolveHeroImage } from '#shared/utils/resolveHeroImage'
import {
  responsibilityHeroImage,
  responsibilityPageApi,
  responsibilityPageTitle,
} from '~/data/responsibilityPage'

/** Герой страницы: заголовок и кадры блока `hero` либо фото макета. */
export type ResponsibilityHeroView = {
  title: string
  imageSrc: string
  /** Кадр для телефона: `image_mobile` из CMS, без него — тот же кадр. */
  imageSrcMobile: string
  imageAlt: string
}

/** Что читает страница «Социальная ответственность»: герой, принципы, инициативы и SEO. */
export type ResponsibilityPageView = {
  title: string
  hero: ResponsibilityHeroView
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
    hero: resolveHero(api.hero, title),
    features: api.features,
    tabsPoints: api.tabsPoints,
    awards: api.awards,
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/**
 * Кадр героя: картинка из CMS, без неё — фото макета. Подпись в админке не хранится:
 * у фото CMS она собирается из заголовка, у кадра макета — своя.
 */
function resolveHero(hero: PageHeroBlock | null, pageTitle: string): ResponsibilityHeroView {
  return {
    title: hero?.title || pageTitle,
    ...resolveHeroImage(hero?.image, hero?.imageMobile, responsibilityHeroImage.src),
    imageAlt: hero?.image ? resolveAlt(pageTitle) : responsibilityHeroImage.alt,
  }
}
