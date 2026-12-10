import type { SitemapUrl } from '#shared/types/sitemap'

const XML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => XML_ENTITIES[char] ?? char)
}

/**
 * XML карты сайта (протокол sitemaps.org 0.9): в `loc` — абсолютный адрес из origin и путь.
 * `<lastmod>` ставится только при известной дате: пустой тег робот прочитал бы как
 * «страница менялась сейчас», а такой сигнал не должен меняться на каждой сборке.
 */
export function buildSitemapXml(origin: string, urls: readonly SitemapUrl[]): string {
  const base = origin.replace(/\/+$/, '')

  const entries = urls.map(({ path, lastmod }) => {
    const loc = `    <loc>${escapeXml(`${base}${path}`)}</loc>`

    if (!lastmod) return ['  <url>', loc, '  </url>'].join('\n')

    return ['  <url>', loc, `    <lastmod>${lastmod}</lastmod>`, '  </url>'].join('\n')
  })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}
