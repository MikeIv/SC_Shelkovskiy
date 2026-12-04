import type { ApiEnvelope } from '#shared/types/api'
import type {
  PageContactCardBlock,
  PageData,
  PageFormBlock,
  PageHeroBlock,
  PageStatsBlock,
  PageTabsPointsBlock,
} from '#shared/types/page'
import type { TenantsAdvantage, TenantsStat } from '#shared/types/tenants'
import { resolveAlt } from '#shared/utils/resolveAlt'
import { resolveHeroImage } from '#shared/utils/resolveHeroImage'
import { tenantsHeroImage, tenantsPageApi, tenantsPageTitle } from '~/data/tenantsPage'

/** Пропсы героя «Арендаторам»: заголовок, описание и картинка блока `hero`. */
export type TenantsHeroView = {
  title: string
  description: string
  imageSrc: string
  /** Кадр для телефона: `image_mobile` из CMS, без него — тот же кадр. */
  imageSrcMobile: string
  imageAlt: string
}

/** Секция «Цифры»: блок `stats`. */
export type TenantsStatsView = {
  title: string
  description: string
  items: TenantsStat[]
}

/** Секция «Преимущества»: блок `tabs_points` (вкладки на десктопе, аккордеон на мобильном). */
export type TenantsAdvantagesView = {
  title: string
  items: TenantsAdvantage[]
}

/** Что читает страница «Арендаторам»: заголовок, блоки в порядке админки и SEO. */
export type TenantsPageView = {
  title: string
  hero: TenantsHeroView
  stats: TenantsStatsView | null
  advantages: TenantsAdvantagesView | null
  /** Блок `form`: форма аренды и рекламы; без него секции заявки нет. */
  form: PageFormBlock | null
  /** Блок `contact_card`: карточка контактов отдела рядом с формой. */
  contactCard: PageContactCardBlock | null
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Арендаторам»: `GET /api/pages/tenants` (title, seo и блоки `hero`, `stats`,
 * `tabs_points`, `form`, `contact_card`). Ошибочный ответ подменяется моком `tenantsPageApi`
 * (`useApiData`): страница остаётся на контенте из `~/data/tenantsPage`.
 */
export function useTenantsPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/tenants', () => ({
    data: tenantsPageApi,
  }))

  const page = computed(() => resolveTenantsPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveTenantsPage(api: PageData): TenantsPageView {
  const title = api.title || tenantsPageTitle

  return {
    title,
    hero: resolveHero(api.hero, title),
    stats: resolveStats(api.stats),
    advantages: resolveAdvantages(api.tabsPoints),
    form: api.form,
    contactCard: api.contactCard,
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/**
 * Картинка — из CMS: без картинки остаётся фото макета. На телефоне — `image_mobile`,
 * без него — та же картинка. Кнопка героя не выводится: `buttons` из CMS страница
 * «Арендаторам» не читает.
 */
function resolveHero(hero: PageHeroBlock | null, pageTitle: string): TenantsHeroView {
  return {
    title: hero?.title || pageTitle,
    description: hero?.description ?? '',
    ...resolveHeroImage(hero?.image, hero?.imageMobile, tenantsHeroImage.src),
    /** В админке нет поля `alt`: подпись берём из заголовка, у мока — своя. */
    imageAlt: hero?.image ? resolveAlt(hero.title || pageTitle) : tenantsHeroImage.alt,
  }
}

/** Без строк цифр секции нечего выводить: заголовок над пустой сеткой выглядит поломкой. */
function resolveStats(block: PageStatsBlock | null): TenantsStatsView | null {
  if (!block?.items.length) return null

  return {
    title: block.title,
    description: block.description,
    items: block.items.map((item, index) => ({
      id: `stat-${index}`,
      value: item.value,
      label: item.label,
    })),
  }
}

/** Подпись картинки вкладки в CMS не хранится — берём её из заголовка вкладки. */
function resolveAdvantages(block: PageTabsPointsBlock | null): TenantsAdvantagesView | null {
  if (!block?.items.length) return null

  return {
    title: block.title,
    items: block.items.map((item, index) => ({
      id: `advantage-${index}`,
      title: item.title,
      imageSrc: item.image,
      imageAlt: resolveAlt(item.title),
      points: item.points,
    })),
  }
}
