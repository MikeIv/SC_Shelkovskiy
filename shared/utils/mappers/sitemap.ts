import type { SitemapUrl } from '#shared/types/sitemap'
import { asRecord, sitePath, text } from '#shared/utils/apiRecord'
import { tenantCatalogs } from '#shared/utils/tenantPath'

/**
 * Одиночные страницы сайта. `/privacy` прежнего сайта сюда не входит: политика теперь
 * живёт разделом на `/rules` (`/rules#policy`), и старый адрес отдал бы 404.
 * `/login` в карту не попадает: страница не для роботов.
 */
const PAGE_PATHS: ReadonlySet<string> = new Set([
  '/',
  '/about',
  '/awards',
  '/cafes',
  '/cinema',
  '/contacts',
  '/directions',
  '/entertainment',
  '/events',
  '/gallery',
  '/gift-cards',
  '/loyalty',
  '/map',
  '/news',
  '/parking',
  '/responsibility',
  '/rules',
  '/services',
  '/shops',
  '/tenants',
  '/vacancies',
])

/** Разделы с детальными страницами: `/{раздел}/{slug}`. */
const DETAIL_SECTIONS: ReadonlySet<string> = new Set([
  ...tenantCatalogs,
  'news',
  'events',
  'awards',
  'cinema',
])

/** Путь из ответа API: только путь сайта, без query, хвостового слэша и пустого значения. */
function normalizePath(value: unknown): string {
  const path = sitePath(value).split(/[?#]/)[0] ?? ''
  if (!path) return ''

  const trimmed = path.replace(/\/+$/, '')
  return trimmed || '/'
}

/** Смещение или `Z` в конце ISO-времени: без него `new Date` возьмёт часовой пояс сервера. */
const ISO_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/

/** `updated_at` → W3C-дата в UTC. Невалидная или не ISO-дата — `null`: без тега, а не с мусором. */
function toLastmod(value: unknown): string | null {
  const raw = text(value)
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return null

  const withTime = raw.length === 10 ? `${raw}T00:00:00` : raw
  const normalized = ISO_OFFSET.test(withTime) ? withTime : `${withTime}Z`

  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** Адрес отдаёт фронтенд: страница из `app/pages` или детальная известного раздела. */
function isRoutablePath(path: string): boolean {
  if (PAGE_PATHS.has(path)) return true

  const segments = path.split('/').filter(Boolean)
  return segments.length === 2 && DETAIL_SECTIONS.has(segments[0] ?? '')
}

/**
 * Дата раздела без собственной даты — самый свежий дочерний адрес: листинг меняется,
 * когда меняется любая его карточка. У `/gallery`, `/vacancies` и `/map` дочерних
 * страниц нет, поэтому остаются без `<lastmod>`: «сейчас» или дата сборки вместо
 * настоящей даты только обесценивают тег. Дата из CMS, если она есть, не перебивается.
 */
function withSectionDates(urls: readonly SitemapUrl[]): SitemapUrl[] {
  /** Все даты приведены к ISO UTC, поэтому строковое сравнение даёт хронологию. */
  const newestBySection = new Map<string, string>()
  let newestOverall: string | null = null

  for (const { path, lastmod } of urls) {
    if (!lastmod) continue
    if (!newestOverall || lastmod > newestOverall) newestOverall = lastmod

    const section = path.split('/').filter(Boolean)[0]
    if (!section) continue

    const current = newestBySection.get(section)
    if (!current || lastmod > current) newestBySection.set(section, lastmod)
  }

  if (!newestOverall) return [...urls]

  return urls.map(({ path, lastmod }) => {
    if (lastmod) return { path, lastmod }

    if (path === '/') return { path, lastmod: newestOverall }

    const segments = path.split('/').filter(Boolean)
    if (segments.length !== 1) return { path, lastmod: null }

    return { path, lastmod: newestBySection.get(segments[0] ?? '') ?? null }
  })
}

/**
 * `GET /sitemap` → строки карты сайта. В карту попадают только адреса, которые отдаёт
 * фронтенд: неизвестный путь отброшен, дубликат оставляет первую дату.
 */
export function mapSitemap(items: readonly unknown[]): SitemapUrl[] {
  const seen = new Set<string>()
  const urls: SitemapUrl[] = []

  for (const item of items) {
    const record = asRecord(item)
    if (!record) continue

    const path = normalizePath(record.url)
    if (!path || !isRoutablePath(path) || seen.has(path)) continue

    seen.add(path)
    urls.push({ path, lastmod: toLastmod(record.updated_at) })
  }

  return withSectionDates(urls)
}
