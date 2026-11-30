import type { HomeIntroBannerTheme } from '#shared/types/home'

/** Слайд `GET /home`. */
export type HomeSlideDto = {
  id: number
  title: string | null
  description: string | null
  image: string
  image_mobile: string | null
  video: string | null
  url: string | null
  /** «Фон баннера»: светлый / тёмный / смешанный; `null` — не выбрано в админке. */
  theme?: HomeIntroBannerTheme | null
}

/**
 * Карточка `data.feed[]`. В спеке `period` и `source.slug` обязательны,
 * в живом ответе у новостей `period: null`, а `slug` есть только у `kind: tenant`.
 */
export type HomeFeedItemDto = {
  type: string | null
  slug: string | null
  title: string | null
  image: string | null
  date: string | null
  period: {
    from: string | null
    to: string | null
  } | null
  source: {
    kind: string | null
    name: string | null
    slug?: string | null
  } | null
  url: string | null
}

/** Альбом `data.gallery[]`. Списка фото в ручке нет — только обложка. */
export type HomeGalleryItemDto = {
  slug: string | null
  title: string | null
  date: string | null
  cover: string | null
  photos_count: number | null
  has_video: boolean | null
}

/**
 * Плитка `data.categories[]`. В админке у категории две картинки под макет блока
 * (прямоугольник и круг) и ссылка на отфильтрованный каталог.
 */
export type HomeCategoryDto = {
  slug: string | null
  title: string | null
  image_left: string | null
  image_right: string | null
  url: string | null
}

/**
 * Элемент `data.brands[]`. В OpenAPI схема не описана; живой ответ отдаёт `slug`, `name`,
 * `logo` и `image` (фото для бегущей строки, `logo` — фолбэк на бэке) плюс `url` страницы
 * арендатора.
 */
export type HomeBrandItemDto = {
  slug: string | null
  name: string | null
  logo: string | null
  image: string | null
  url: string | null
}

/**
 * Карточка `data.promo_cards[]` («Программа лояльности», «Подарочные карты»).
 * `button` — «Текст кнопки» из админки; `null` (поле пустое) — сайт подставляет свой текст.
 */
export type HomePromoCardDto = {
  id: number
  title: string | null
  description: string | null
  image: string | null
  url: string | null
  button: string | null
}

/**
 * Тело `GET /home`.
 */
export type HomeResponseDto = {
  data: {
    slides: HomeSlideDto[]
    feed: HomeFeedItemDto[]
    brands: HomeBrandItemDto[]
    categories: HomeCategoryDto[]
    gallery: HomeGalleryItemDto[]
    video_url: string | null
    /** Раздел появился позже остальных: старые ответы стенда приходят без него. */
    promo_cards?: HomePromoCardDto[]
  }
}
