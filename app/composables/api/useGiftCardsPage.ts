import type { ApiEnvelope } from '#shared/types/api'
import type { GiftCardsFaqItem, GiftCardsFeature, GiftCardsStep } from '#shared/types/giftCards'
import type {
  PageData,
  PageFaqBlock,
  PageFeaturesBlock,
  PageHeroBlock,
  PageStepsBlock,
} from '#shared/types/page'
import { giftCardsInfo, giftCardsPageApi } from '~/data/giftCardsPage'

/** Пропсы героя «Подарочных карт»: блок `hero` плюс фигуры, которых в админке нет. */
export type GiftCardsHeroView = {
  title: string
  description: string
  shapesSrc: string
  /** Композиция подарочных карт: одно изображение, углы карт уже в самом файле. */
  imageSrc: string
}

/** Секция «Преимущества»: блок `features` и картинка-промо из макета. */
export type GiftCardsFeaturesView = {
  title: string
  imageSrc: string
  imageAlt: string
  items: GiftCardsFeature[]
}

/** Секция «Как это работает»: блок `steps` и водяной знак из макета. */
export type GiftCardsHowView = {
  title: string
  watermarkSrc: string
  steps: GiftCardsStep[]
}

/** Секция «Ответы на вопросы»: блок `faq`; `defaultOpenId` раскрывает вопрос по умолчанию. */
export type GiftCardsFaqView = {
  title: string
  items: GiftCardsFaqItem[]
  defaultOpenId: string
}

/** Что читает страница «Подарочные карты»: заголовок, блоки в порядке админки и SEO. */
export type GiftCardsPageView = {
  title: string
  hero: GiftCardsHeroView
  features: GiftCardsFeaturesView | null
  how: GiftCardsHowView | null
  faq: GiftCardsFaqView | null
  seoTitle: string
  seoDescription: string | undefined
  seoOgImage: string | undefined
}

/**
 * Страница «Подарочные карты»: `GET /api/pages/gift-cards` (title, seo и блоки `hero`,
 * `features`, `steps`, `faq`). Ошибочный ответ подменяется моком `giftCardsPageApi`
 * (`useApiData`): страница остаётся на контенте из `~/data/giftCardsPage`.
 */
export function useGiftCardsPage() {
  const result = useApiData<ApiEnvelope<PageData>>('/api/pages/gift-cards', () => ({
    data: giftCardsPageApi,
  }))

  const page = computed(() => resolveGiftCardsPage(result.data.value.data))

  return {
    page,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function resolveGiftCardsPage(api: PageData): GiftCardsPageView {
  const title = api.title || giftCardsInfo.title

  return {
    title,
    hero: resolveHero(api.hero, title),
    features: resolveFeatures(api.features),
    how: resolveHow(api.steps),
    faq: resolveFaq(api.faq),
    seoTitle: api.seo?.title || title,
    seoDescription: api.seo?.description || undefined,
    seoOgImage: api.seo?.ogImage || undefined,
  }
}

/**
 * Картинку героя даёт CMS: одно изображение с обеими картами. Пустое поле заменяется
 * композицией макета — фигуры и водяной знак в админке не настраиваются.
 */
function resolveHero(hero: PageHeroBlock | null, pageTitle: string): GiftCardsHeroView {
  return {
    title: hero?.title || pageTitle,
    description: hero?.description ?? '',
    shapesSrc: giftCardsInfo.shapesSrc,
    imageSrc: hero?.image || giftCardsInfo.heroImageSrc,
  }
}

/**
 * Без пунктов секция не выводится: заголовок над пустым списком выглядит поломкой.
 * Постер — из CMS, пустое поле заменяется картинкой макета; подписи в админке нет.
 */
function resolveFeatures(block: PageFeaturesBlock | null): GiftCardsFeaturesView | null {
  if (!block?.items.length) return null

  return {
    title: block.title,
    imageSrc: block.image || giftCardsInfo.featuresImage,
    imageAlt: giftCardsInfo.featuresImageAlt,
    items: block.items.map((item, index) => ({
      id: `feature-${index}`,
      title: item.title,
      text: item.text,
    })),
  }
}

/** Без шагов секция не выводится: подложка с водяным знаком остаётся без контента. */
function resolveHow(block: PageStepsBlock | null): GiftCardsHowView | null {
  if (!block?.items.length) return null

  return {
    title: block.title,
    watermarkSrc: giftCardsInfo.howWatermark,
    steps: block.items.map((item, index) => ({
      id: `step-${index}`,
      number: item.number,
      text: item.text,
    })),
  }
}

/**
 * Id пункта — ещё и id панели аккордеона. В кадре раскрыт второй вопрос; при одном
 * пункте компонент раскрывает первый сам.
 */
function resolveFaq(block: PageFaqBlock | null): GiftCardsFaqView | null {
  if (!block?.items.length) return null

  const items: GiftCardsFaqItem[] = block.items.map((item, index) => ({
    id: `gift-faq-${index}`,
    question: item.question,
    answer: item.answer,
  }))

  return {
    title: block.title,
    items,
    defaultOpenId: items[1]?.id ?? '',
  }
}
