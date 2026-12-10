/** Страница карты сайта: путь от корня и дата последней правки контента. */
export type SitemapUrl = {
  /** Путь сайта без origin: `/shops/befree`. */
  path: string
  /** W3C-дата для `<lastmod>`; `null` — в CMS у страницы нет даты правки. */
  lastmod: string | null
}
