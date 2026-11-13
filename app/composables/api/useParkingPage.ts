import type { ApiEnvelope } from '#shared/types/api'
import type { PageData, PageMediaTextBlock, PageSchemeBlock } from '#shared/types/page'
import { parkingInfo, parkingPageApi } from '~/data/parkingPage'

/** Что читает страница «Парковка»: заголовок, схема уровней, блоки «картинка и текст» и SEO. */
export type ParkingPageView = {
  title: string
  scheme: PageSchemeBlock | null
  mediaTexts: PageMediaTextBlock[]
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Парковка»: `GET /api/pages/parking` (title, seo, блоки `scheme` и `media_text`).
 * Ошибочный ответ подменяется моком `parkingPage` (`useApiData`): схема остаётся на карте
 * этажа из `parkingInfo`, поэтому переключатель работает и до заливки схем в CMS.
 */
export function useParkingPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/parking', () => ({
    data: parkingPageApi,
  }))

  const page = computed(() => resolveParkingPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveParkingPage(api: PageData): ParkingPageView {
  const title = api.title || parkingInfo.title

  return {
    title,
    scheme: resolveScheme(api.scheme),
    /** Блок «картинка и текст» без картинки не выводится: картинка в нём — половина секции. */
    mediaTexts: api.mediaTexts.filter((block) => block.image !== ''),
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/** Уровень без картинки показывает карту из мока: подпись и переключатель остаются на месте. */
function resolveScheme(scheme: PageSchemeBlock | null): PageSchemeBlock | null {
  if (!scheme) return null

  return {
    ...scheme,
    levels: scheme.levels.map((level) => ({
      ...level,
      image: level.image || parkingInfo.mapSrc,
    })),
  }
}
