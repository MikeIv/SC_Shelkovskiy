import type { ApiEnvelope } from '#shared/types/api'
import type { PageData, PageHeroBlock } from '#shared/types/page'
import {
  loyaltyPageApi,
  loyaltyPageTitle,
  loyaltySoonHero,
  loyaltySoonImageMobile,
} from '~/data/loyaltyPage'

/**
 * Пропсы первого блока страницы: поля блока `hero` плюс портретный кадр из макета,
 * которого в админке пока нет.
 */
export type LoyaltyHeroView = {
  title: string
  description: string
  imageSrc: string
  imageSrcMobile: string
  ctaLabel: string
}

/** Что читает страница «Программа лояльности»: заголовок, первый блок и SEO. */
export type LoyaltyPageView = {
  title: string
  hero: LoyaltyHeroView
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Программа лояльности»: `GET /api/pages/loyalty` (title, seo, блок `hero`).
 * Пока содержание программы не согласовано, страница показывает заглушку «Скоро!»,
 * и её первый блок берёт заголовок, текст, картинку и кнопку из админки.
 * Остальные секции страницы статичны. Ошибочный ответ подменяется моком
 * (`useApiData`): заглушка остаётся на контенте из `loyaltySoonHero`.
 */
export function useLoyaltyPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/loyalty', () => ({
    data: loyaltyPageApi,
  }))

  const page = computed(() => resolveLoyaltyPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveLoyaltyPage(api: PageData): LoyaltyPageView {
  const title = api.title || loyaltyPageTitle

  return {
    title,
    hero: resolveHero(api.hero, title),
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/**
 * Текст, картинка и кнопка — из CMS: пустые поля не подменяются старым моком.
 * Мобильный кадр берётся из макета, пока в админке нет отдельного поля под него.
 * `url` кнопки не маппится: форма подписки одна на сайт и она в футере, а адрес из
 * админки ведёт на главную.
 */
function resolveHero(hero: PageHeroBlock | null, pageTitle: string): LoyaltyHeroView {
  const button = hero?.buttons[0]

  return {
    title: hero?.title || pageTitle,
    description: hero?.description ?? '',
    imageSrc: hero?.image || loyaltySoonHero.image,
    imageSrcMobile: loyaltySoonImageMobile,
    ctaLabel: button?.label ?? '',
  }
}
