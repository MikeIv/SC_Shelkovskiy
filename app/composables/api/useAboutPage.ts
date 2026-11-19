import type { ApiEnvelope } from '#shared/types/api'
import type { HomeBrandRow, HomeLoyaltyCard } from '#shared/types/home'
import type { PageData } from '#shared/types/page'
import { toHomeLoyaltyCard } from '#shared/utils/mappers/promoCard'
import { aboutLead, aboutPageApi } from '~/data/aboutPage'
import { homeBrandRows } from '~/data/homeBrandItems'
import { homeLoyaltyItems } from '~/data/homeLoyaltyItems'

/** Лид страницы: блок `text` CMS, а без него — локальный контент. */
export type AboutLeadView = {
  title: string
  /** HTML из CMS после `sanitizeApiHtml`. */
  html: string
}

/** Что читает страница «О нас»: лид, бегущая строка брендов и карточки лояльности/подарочных карт. */
export type AboutPageView = {
  lead: AboutLeadView
  brands: HomeBrandRow[]
  /** Лента собрана из демо-данных: блока `brands_marquee` в CMS нет или он пуст. */
  brandsDemo: boolean
  promo: HomeLoyaltyCard[]
  /** Карточки собраны из демо-данных: блока `promo_cards` в CMS нет или он пуст. */
  promoDemo: boolean
}

/**
 * Страница «О нас»: из `GET /api/pages/about` читаются блок `text` (лид), `brands_marquee`
 * и `promo_cards`, остальные секции живут на контенте `~/data/aboutPage`.
 * Ошибочный ответ подменяется моком (`useApiData`), а пустой блок — демо-данными главной.
 */
export function useAboutPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/about', () => ({
    data: aboutPageApi,
  }))

  const page = computed(() => resolveAboutPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveAboutPage(api: PageData): AboutPageView {
  return {
    lead: {
      title: api.text?.title || aboutLead.title,
      html: api.text?.html || aboutLead.html,
    },
    brands: api.brands.length ? api.brands : homeBrandRows,
    brandsDemo: !api.brands.length,
    /**
     * Карточки CMS: вариант раскладки выбирает ссылка, «Текст кнопки» перекрывает текст сайта
     * (`toHomeLoyaltyCard`); пустой блок закрывают демо-карточки главной.
     */
    promo: api.promoCards.length ? api.promoCards.map(toHomeLoyaltyCard) : homeLoyaltyItems,
    promoDemo: !api.promoCards.length,
  }
}
