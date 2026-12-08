import type { NewsCardItem } from '#shared/types/news'

/**
 * «Фон баннера» в админке: светлый / тёмный кадр или смешанный — светлый кадр с затенением.
 * Без значения — дефолтный тёмный хром.
 */
export type HomeIntroBannerTheme = 'light' | 'dark' | 'mix'

export type HomeIntroSlide = {
  id: string
  title: string
  description?: string
  theme?: HomeIntroBannerTheme
  /** Desktop / широкий кадр. */
  imageSrc: string
  /** Портретный кадр для mobile (до desktop). */
  imageSrcMobile?: string
  imageAlt: string
  /** Целевая страница заголовка (`url` из админки): путь сайта или полный URL. */
  to?: string
  /** `to` — адрес чужого сайта: открывается в новой вкладке. */
  external?: boolean
}

export type HomeBrandShape = 'circle' | 'squircle'

export type HomeBrandImageCrop = 'wide' | 'ekonika'

export type HomeBrandItem = {
  id: string
  name: string
  imageSrc: string
  imageAlt: string
  /**
   * Форма логотипа. В контракте API поля нет: чередование `squircle` / `circle`
   * задаёт `mapHomeBrands` по позиции в ленте, у мока формы прописаны явно.
   */
  shape?: HomeBrandShape
  /** Кадрирование картинки мока; для картинки из API не задаётся. */
  imageCrop?: HomeBrandImageCrop
  /** Страница арендатора (`url` из API). Без неё логотип остаётся некликабельным. */
  to?: string
}

export type HomeBrandRow = {
  id: string
  direction: 'rtl' | 'ltr'
  items: HomeBrandItem[]
}

export type HomeLoyaltyCardVariant = 'loyalty' | 'gift'

export type HomeLoyaltyCard = {
  id: string
  title: string
  description: string
  /** Влияет только на раскладку иллюстрации: карточки блока отличаются композицией. */
  variant: HomeLoyaltyCardVariant
  /** Единое изображение иллюстрации: в админке у карточки одно поле `image`. */
  imageSrc: string
  imageAlt: string
  buttonLabel: string
  to?: string
}

export type HomeShopCategoryImageCrop = 'wide'

export type HomeShopCategory = {
  id: string
  title: string
  leftImageSrc: string
  leftImageAlt: string
  rightImageSrc: string
  rightImageAlt: string
  leftImageCrop?: HomeShopCategoryImageCrop
  /** Куда ведёт плитка: путь сайта из `url` админки (`/shops?category=…`). */
  to?: string
}

/**
 * Карточка раздела «Кино». Витрина показывает только карточку фильма: цены, кнопки покупки
 * и ссылки на Афишу бэкенд отдаёт, но в карточку они не попадают.
 */
export type HomeCinemaFilm = {
  id: string
  title: string
  genres: string
  posterSrc: string
  posterAlt: string
  ageRating?: string
  /**
   * Все сеансы киносуток по Москве, `["17:35", "18:00"]`. Сеансы после полуночи
   * до 05:59 бэкенд относит к предыдущему дню — своего пересчёта не делаем.
   */
  sessions?: string[]
  /** Сеансы по форматам показа на детальной странице; без поля — один блок «2D». */
  sessionGroups?: { label: string; times: string[] }[]
  description?: string
  duration?: string
  country?: string
  director?: string
  cast?: string
}

export type HomeGalleryAlbum = {
  id: string
  title: string
  date: string
  imageSrc: string
  imageAlt: string
  photoCount: number
  /** В альбоме есть видео: при `photoCount: 0` карточка помечается «Видео» и не открывает просмотрщик. */
  hasVideo?: boolean
  /** Фото альбома для lightbox; без `to` карточка открывает просмотр. */
  photos?: string[]
  to?: string
}

/** Ответ `/api/home`: UI-типы, те же, что у моков главной. */
export type HomePageData = {
  slides: HomeIntroSlide[]
  feed: NewsCardItem[]
  brands: HomeBrandRow[]
  categories: HomeShopCategory[]
  gallery: HomeGalleryAlbum[]
  /** Блок `promo_cards`: карточки лояльности и подарочных карт (CTA — `buttonLabel`). */
  promoCards: HomeLoyaltyCard[]
  /** Ссылка на видео со стенда. На главной не выводится: ролика в макете нет. */
  videoUrl: string | null
}
