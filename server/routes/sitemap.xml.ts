import type { ApiRequest } from '#shared/api/request'
import { isDirectApiBase } from '#shared/api/directBase'
import { sitemapEndpoint } from '#shared/api/endpoints'
import { buildSitemapXml } from '#shared/utils/sitemapXml'
import { siteUrl } from '~/data/siteMeta'
import { apiFetch } from '../utils/apiFetch'
import { serverApi } from '../utils/serverApi'

/**
 * Карта сайта для роботов: адрес указан в `robots.txt` (`/sitemap.xml`).
 *
 * Даты правки приходят из CMS (`GET /sitemap`), поэтому `<lastmod>` меняется вслед
 * за контентом, а не на каждой сборке. На статике маршрут пререндерится (`nuxt.config`
 * → `prerender:routes`): даты снимаются сборкой, а не запросом.
 *
 * Транспорт выбирается режимом данных: прямой (`public.apiBase` абсолютный) — публичная
 * база без Basic, как в браузере; прокси-режим — `apiFetch` с приватной базой.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const request: ApiRequest = isDirectApiBase(config.public.apiBase)
    ? serverApi(event)
    : apiFetch(event)

  const urls = await sitemapEndpoint.load(request, {})

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')

  return buildSitemapXml(siteUrl, urls)
})
