import type { ApiEnvelope } from '#shared/types/api'
import type { PageData, PageHeroBlock } from '#shared/types/page'
import { resolveAlt } from '#shared/utils/resolveAlt'
import { tenantsHero, tenantsPageApi, tenantsPageTitle } from '~/data/tenantsPage'

/** Пропсы героя «Арендаторам»: поля блока `hero` плюс подписи, которые экран берёт из мока. */
export type TenantsHeroView = {
  title: string
  description: string
  imageSrc: string
  imageAlt: string
  ctaLabel: string
  ctaTo: string
}

/** Что читает страница «Арендаторам»: заголовок, первый блок и SEO. */
export type TenantsPageView = {
  title: string
  hero: TenantsHeroView
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Арендаторам»: `GET /api/pages/tenants` (title, seo, блок `hero`).
 * Остальные секции статичны. Ошибочный ответ подменяется моком `tenantsPageApi`
 * (`useApiData`): герой остаётся на контенте из `tenantsHero`.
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
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/** Картинка и кнопка — из CMS: без картинки остаётся фото макета, без кнопки CTA не выводится. */
function resolveHero(hero: PageHeroBlock | null, pageTitle: string): TenantsHeroView {
  const button = hero?.buttons[0]

  return {
    title: hero?.title || pageTitle,
    description: hero?.description ?? '',
    imageSrc: hero?.image || tenantsHero.imageSrc,
    /** В админке нет поля `alt`: подпись берём из заголовка, у мока — своя. */
    imageAlt: hero?.image ? resolveAlt(hero.title || pageTitle) : tenantsHero.imageAlt,
    ctaLabel: button?.label ?? '',
    ctaTo: button?.url ?? '',
  }
}
