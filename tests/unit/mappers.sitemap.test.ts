import { describe, expect, it } from 'vitest'
import type { SitemapUrl } from '#shared/types/sitemap'
import { mapSitemap } from '#shared/utils/mappers/sitemap'
import { buildSitemapXml } from '#shared/utils/sitemapXml'

/**
 * Карта сайта: адреса из `GET /sitemap` проходят фильтр маршрутов фронтенда, а `lastmod`
 * попадает в XML только с валидной датой из CMS — пустого тега быть не должно.
 */

const ORIGIN = 'https://schelkovsky-trc.ru'

describe('mapSitemap', () => {
  it('оставляет страницы фронтенда, отбрасывает неизвестные и внешние адреса', () => {
    const urls = mapSitemap([
      { url: '/', updated_at: null },
      { url: '/shops', updated_at: null },
      { url: '/shops/befree', updated_at: '2026-10-01T09:43:23+03:00' },
      { url: '/news/winter', updated_at: '2026-09-30' },
      { url: '/cinema/28309', updated_at: null },
      { url: '/privacy', updated_at: '2026-10-08T11:09:55+03:00' },
      { url: '/scheme', updated_at: null },
      { url: 'https://schelkovsky-trc.ru/about', updated_at: null },
      { url: '/about/', updated_at: '2026-08-27T08:41:17+00:00' },
      { url: '/shops/befree', updated_at: '2026-09-30T00:00:00+00:00' },
    ])

    expect(urls).toEqual([
      { path: '/', lastmod: '2026-10-01T06:43:23.000Z' },
      { path: '/shops', lastmod: '2026-10-01T06:43:23.000Z' },
      { path: '/shops/befree', lastmod: '2026-10-01T06:43:23.000Z' },
      { path: '/news/winter', lastmod: '2026-09-30T00:00:00.000Z' },
      { path: '/cinema/28309', lastmod: null },
      { path: '/about', lastmod: '2026-08-27T08:41:17.000Z' },
    ])
  })

  it('раздел без даты берёт свежайшую дочернюю страницу, собственная дата не перебивается', () => {
    const urls = mapSitemap([
      { url: '/news', updated_at: null },
      { url: '/news/first', updated_at: '2026-09-01T10:00:00+03:00' },
      { url: '/news/second', updated_at: '2026-09-03T10:00:00+03:00' },
      { url: '/events', updated_at: '2026-08-01T10:00:00+03:00' },
      { url: '/events/one', updated_at: '2026-09-09T10:00:00+03:00' },
      { url: '/gallery', updated_at: null },
      { url: '/vacancies', updated_at: null },
      { url: '/map', updated_at: null },
    ])

    expect(urls).toEqual([
      { path: '/news', lastmod: '2026-09-03T07:00:00.000Z' },
      { path: '/news/first', lastmod: '2026-09-01T07:00:00.000Z' },
      { path: '/news/second', lastmod: '2026-09-03T07:00:00.000Z' },
      { path: '/events', lastmod: '2026-08-01T07:00:00.000Z' },
      { path: '/events/one', lastmod: '2026-09-09T07:00:00.000Z' },
      { path: '/gallery', lastmod: null },
      { path: '/vacancies', lastmod: null },
      { path: '/map', lastmod: null },
    ])
  })

  it('обрезает query и хвостовой слэш, мусор и невалидная дата — без строки и без `lastmod`', () => {
    const urls = mapSitemap([
      null,
      'строка',
      { url: 42 },
      { title: 'без url' },
      { url: '/news/winter', updated_at: 'не дата' },
      { url: '/news/winter?utm=1#top', updated_at: '2026-09-30T10:00:00' },
      { url: '/events/zhivi', updated_at: '2026-09-29T18:39:08' },
    ])

    expect(urls).toEqual([
      { path: '/news/winter', lastmod: null },
      { path: '/events/zhivi', lastmod: '2026-09-29T18:39:08.000Z' },
    ])
  })
})

describe('buildSitemapXml', () => {
  it('собирает документ со схемой sitemaps.org и опускает `lastmod` без даты', () => {
    const urls: SitemapUrl[] = [
      { path: '/', lastmod: null },
      { path: '/shops/befree', lastmod: '2026-10-01T06:43:23.000Z' },
    ]

    expect(buildSitemapXml(`${ORIGIN}/`, urls)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${ORIGIN}/</loc>`,
        '  </url>',
        '  <url>',
        `    <loc>${ORIGIN}/shops/befree</loc>`,
        '    <lastmod>2026-10-01T06:43:23.000Z</lastmod>',
        '  </url>',
        '</urlset>',
        '',
      ].join('\n'),
    )
  })

  it('экранирует спецсимволы XML в адресе', () => {
    const xml = buildSitemapXml(ORIGIN, [{ path: '/a&b', lastmod: null }])

    expect(xml).toContain(`<loc>${ORIGIN}/a&amp;b</loc>`)
  })

  it('без страниц отдаёт пустую карту', () => {
    expect(buildSitemapXml(ORIGIN, [])).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '</urlset>',
        '',
      ].join('\n'),
    )
  })
})
