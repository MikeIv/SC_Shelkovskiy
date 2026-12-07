import type { AboutFeature, AboutStat } from '#shared/types/about'
import type { ApiEnvelope } from '#shared/types/api'
import type { HomeBrandRow, HomeLoyaltyCard } from '#shared/types/home'
import type { PageData, PageStatItem } from '#shared/types/page'
import { toHomeLoyaltyCard } from '#shared/utils/mappers/promoCard'
import { resolveHeroImage } from '#shared/utils/resolveHeroImage'
import {
  aboutDesign,
  aboutFeatures,
  aboutFeaturesTitle,
  aboutHero,
  aboutLead,
  aboutPageApi,
  aboutStats,
} from '~/data/aboutPage'
import { homeBrandRows } from '~/data/homeBrandItems'
import { homeLoyaltyItems } from '~/data/homeLoyaltyItems'

/** Лид страницы: блок `text` CMS, а без него — локальный контент. */
export type AboutLeadView = {
  title: string
  /** HTML из CMS после `sanitizeApiHtml`. */
  html: string
  watermarkSrc: string
}

/** Герой: блок `hero`. Подписи картинки в CMS нет — она остаётся локальной. */
export type AboutHeroView = {
  title: string
  description: string
  imageSrc: string
  /** Кадр для телефона: `image_mobile` из CMS, без него — тот же кадр. */
  imageSrcMobile: string
  imageAlt: string
}

/** Секция «Цифры»: блок `stats`. Постер — `image`, проигрывание — только при непустом `video`. */
export type AboutDesignView = {
  title: string
  description: string
  videoPosterSrc: string
  videoPosterAlt: string
  /** Ссылка из CMS: файл или страница плеера. Пустая строка — секция без кнопки play. */
  videoSrc: string
  stats: AboutStat[]
}

/** Секция направлений: блок `directions`. */
export type AboutFeaturesView = {
  title: string
  description: string
  items: AboutFeature[]
}

/** Что читает страница «О нас». */
export type AboutPageView = {
  hero: AboutHeroView
  lead: AboutLeadView
  design: AboutDesignView
  features: AboutFeaturesView
  brands: HomeBrandRow[]
  /** Лента собрана из демо-данных: блока `brands_marquee` в CMS нет или он пуст. */
  brandsDemo: boolean
  promo: HomeLoyaltyCard[]
  /** Карточки собраны из демо-данных: блока `promo_cards` в CMS нет или он пуст. */
  promoDemo: boolean
}

/**
 * Страница «О нас»: `GET /api/pages/about` — блоки `hero`, `text`, `stats`, `directions`,
 * `brands_marquee` и `promo_cards`. Пустое поле и отсутствующий блок закрывает контент
 * `~/data/aboutPage`; пустые бренды и промо — демо-данные главной.
 * Ошибочный ответ целиком подменяется моком (`useApiData`).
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
    hero: {
      title: api.hero?.title || aboutHero.title,
      description: api.hero?.description || aboutHero.description,
      ...resolveHeroImage(api.hero?.image, api.hero?.imageMobile, aboutHero.imageSrc),
      imageAlt: aboutHero.imageAlt,
    },
    lead: {
      title: api.text?.title || aboutLead.title,
      html: api.text?.html || aboutLead.html,
      watermarkSrc: aboutLead.watermarkSrc,
    },
    design: resolveDesign(api),
    features: resolveFeatures(api),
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

function resolveDesign(api: PageData): AboutDesignView {
  const stats = api.stats

  return {
    title: stats?.title || aboutDesign.title,
    description: stats?.description || aboutDesign.description,
    videoPosterSrc: stats?.image || aboutDesign.videoPosterSrc,
    videoPosterAlt: aboutDesign.videoPosterAlt,
    videoSrc: stats?.video ?? '',
    stats: stats?.items.length ? stats.items.map(toAboutStat) : aboutStats,
  }
}

function resolveFeatures(api: PageData): AboutFeaturesView {
  const block = api.directions

  return {
    title: block?.title || aboutFeaturesTitle.title,
    description: block?.description || aboutFeaturesTitle.description,
    items: block?.items.length
      ? block.items.map((item, index) => ({
          id: `direction-${index}`,
          title: item.title,
          description: item.description,
          imageSrc: item.image,
          imageAlt: item.title,
          ...(item.stats.length ? { stats: item.stats } : {}),
        }))
      : aboutFeatures,
  }
}

function toAboutStat(item: PageStatItem, index: number): AboutStat {
  return {
    id: `stat-${index}`,
    value: item.value,
    label: item.label,
  }
}
