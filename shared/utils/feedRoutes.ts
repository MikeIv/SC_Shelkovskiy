import { asRecord, sitePath, text } from './apiRecord'
import { getNewsDetailPath } from './newsPath'

/**
 * Целевой адрес карточки ленты: `url` из админки, без него — детальная из `slug`.
 * Правило одно для карточки (`item.to ?? getNewsDetailPath(item.id)`) и для списка
 * страниц пререндера: иначе статика и клиент разойдутся в адресах.
 */
export function feedItemPath(item: unknown): string {
  const record = asRecord(item)
  if (!record) return ''

  const url = sitePath(record.url)
  if (url) return url

  const slug = text(record.slug)

  return slug ? getNewsDetailPath(slug) : ''
}

/**
 * Страница `/feed`: пути карточек и номер последней страницы.
 *
 * Нужна сборке статики: краулер обходит только ссылки из серверного HTML, а на `/news`
 * серверно рендерится первая страница вкладки «Новости». Карточки СМИ и старые записи
 * без явного списка маршрутов в статику не попадают, и хостинг отдаёт на их адреса
 * `index.html` главной.
 */
export function readFeedPage(page: unknown): { paths: string[]; lastPage: number } {
  const record = asRecord(page)
  const items = record && Array.isArray(record.data) ? record.data : []

  const paths = items.flatMap((item) => {
    const path = feedItemPath(item)
    return path ? [path] : []
  })

  return { paths, lastPage: lastPageOf(record?.meta) }
}

/** `last_page` пагинации Laravel: без `meta` страница считается единственной. */
function lastPageOf(value: unknown): number {
  const meta = asRecord(value)
  const lastPage = meta?.last_page

  if (typeof lastPage !== 'number' || !Number.isFinite(lastPage) || lastPage < 1) return 1

  return Math.floor(lastPage)
}
