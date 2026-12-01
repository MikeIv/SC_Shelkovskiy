import type { ApiEnvelope } from '#shared/types/api'
import type { ParkingTariff } from '#shared/types/parking'
import type {
  PageBenefitsBlock,
  PageData,
  PageHeroBlock,
  PageMediaTextBlock,
  PageSchemeBlock,
  PageStepsBlock,
  PageTariffsBlock,
} from '#shared/types/page'
import type { RulesDocument } from '#shared/types/rules'
import { parkingInfo, parkingPageApi } from '~/data/parkingPage'

/** Пропсы героя парковки: поля `hero` плюс подписи, которые экран подставляет из мока. */
export type ParkingHeroView = {
  title: string
  description: string
  notes: string
  rulesLabel: string
  rulesHref: string
  imageSrc: string
  imageAlt: string
  tariffs: ParkingTariff[]
}

/** Что читает страница «Парковка»: герой, схема, абонементы, льготы и SEO. */
export type ParkingPageView = {
  title: string
  hero: ParkingHeroView
  scheme: PageSchemeBlock | null
  mediaTexts: PageMediaTextBlock[]
  tariffs: PageTariffsBlock | null
  steps: PageStepsBlock | null
  benefits: PageBenefitsBlock[]
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Парковка»: `GET /api/pages/parking` (title, seo, блоки `hero`, `scheme`,
 * `media_text`, `tariffs`, `benefits`). Ошибочный ответ подменяется моком `parkingPage`
 * (`useApiData`): схема остаётся на карте этажа из `parkingInfo`, а секции — на контенте мока.
 * Кнопка «Правила парковки» уточняется документами страницы правил.
 */
export function useParkingPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/parking', () => ({
    data: parkingPageApi,
  }))
  const rules = useRulesPage()

  const page = computed(() =>
    resolveParkingPage(result.data.value.data, rules.page.value.documents),
  )

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveParkingPage(
  api: PageData,
  rulesDocuments: readonly RulesDocument[],
): ParkingPageView {
  const title = api.title || parkingInfo.title

  return {
    title,
    hero: resolveHero(api.hero, title, rulesDocuments),
    scheme: resolveScheme(api.scheme),
    /** Блок «картинка и текст» без картинки не выводится: картинка в нём — половина секции. */
    mediaTexts: api.mediaTexts.filter((block) => block.image !== ''),
    tariffs: api.tariffs,
    steps: api.steps,
    benefits: api.benefits,
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/** Пустые поля героя не подменяются старым моком: контент и цены — только из CMS. */
function resolveHero(
  hero: PageHeroBlock | null,
  pageTitle: string,
  rulesDocuments: readonly RulesDocument[],
): ParkingHeroView {
  const button = hero?.buttons[0]

  return {
    title: hero?.title || pageTitle,
    description: hero?.description ?? '',
    notes: hero?.note ?? '',
    rulesLabel: button?.label ?? '',
    rulesHref: resolveRulesHref(button?.url ?? '', rulesDocuments),
    imageSrc: hero?.image || parkingInfo.imageSrc,
    imageAlt: parkingInfo.imageAlt,
    tariffs: (hero?.tariffs ?? []).map((tariff, index) => ({
      id: `tariff-${index}`,
      label: tariff.label,
      price: tariff.price,
    })),
  }
}

/**
 * Кнопка «Правила парковки» открывает сам документ: в админке её ссылка ведёт на страницу
 * правил, а нужен файл «Правила парковки» из блока `documents` этой страницы. Прямая
 * внешняя ссылка из CMS и пустой список документов остаются как есть.
 */
function resolveRulesHref(cmsUrl: string, documents: readonly RulesDocument[]): string {
  if (!cmsUrl || /^https?:\/\//i.test(cmsUrl)) return cmsUrl

  const document = documents.find((item) => /парков/i.test(item.title))

  return document?.href || cmsUrl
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
