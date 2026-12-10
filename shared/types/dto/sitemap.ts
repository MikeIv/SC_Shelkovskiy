/**
 * Тело `GET /sitemap`: все публичные страницы сайта — относительный `url` и `updated_at`
 * (ISO-дата правки или `null`, если даты у страницы нет). Элементы маппер читает как `unknown`.
 */
export type SitemapResponseDto = {
  data: unknown[]
}
