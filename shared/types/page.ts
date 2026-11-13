import type { AwardsItem } from '#shared/types/awards'
import type { ApiSeo } from '#shared/types/seo'

/** Блок `form` страницы-конструктора (`GET /pages/{slug}`). */
export type PageFormBlock = {
  kind: 'lease' | 'ads' | 'feedback'
  title: string
  description: string
}

/**
 * Блок `map_route`. В админке: «долгота, затем широта» —
 * тот же порядок, что у Яндекс.Карт (`[lng, lat]`).
 */
export type PageMapRoute = {
  address: string
  coordinates: [number, number]
}

/** Файл из блока `documents` страницы-конструктора. */
export type PageDocument = {
  title: string
  url: string
}

/**
 * Уровень блока `scheme`: `label` — подпись переключателя (`-2`), `image` — схема уровня.
 * Пустая строка — картинки в CMS нет, страница подставляет свою.
 */
export type PageSchemeLevel = {
  label: string
  image: string
}

/** Блок `scheme`: схема по уровням с переключателем. */
export type PageSchemeBlock = {
  title: string
  caption: string
  levels: PageSchemeLevel[]
}

/** Сторона картинки в блоке `media_text`. */
export type PageMediaTextPosition = 'left' | 'right'

/** Блок `media_text`: картинка и текст. Пустой `image` — картинки в CMS нет. */
export type PageMediaTextBlock = {
  title: string
  /** HTML из CMS после `sanitizeApiHtml`. */
  html: string
  image: string
  imagePosition: PageMediaTextPosition
}

/** Блок `awards`: последние награды — те же карточки, что у `GET /awards`. */
export type PageAwardsBlock = {
  title: string
  items: AwardsItem[]
}

/**
 * Страница CMS: заголовок, SEO и блоки, которые уже читают готовые экраны.
 * Остальные типы блоков появятся вместе с конструктором страниц.
 */
export type PageData = {
  slug: string
  title: string
  seo: ApiSeo | null
  form: PageFormBlock | null
  mapRoute: PageMapRoute | null
  documents: PageDocument[]
  scheme: PageSchemeBlock | null
  mediaTexts: PageMediaTextBlock[]
  awards: PageAwardsBlock | null
}
