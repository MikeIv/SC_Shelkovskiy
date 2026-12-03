import type { ApiEnvelope } from '#shared/types/api'
import type { AwardsItem } from '#shared/types/awards'
import type { CatalogListData } from '#shared/types/catalog'
import type { EventsListData } from '#shared/types/events'
import type { NewsListData } from '#shared/types/news'
import type { SearchHit } from '#shared/types/search'
import type { TenantCatalog } from '#shared/types/tenantDetail'
import { getAwardsDetailPath } from '#shared/utils/awardsPath'
import { getEventDetailPath } from '#shared/utils/eventsPath'
import { getNewsDetailPath } from '#shared/utils/newsPath'
import { searchMockHits } from '~/data/searchIndex'

/** Сколько записей раздела попадает в индекс: свежие сверху, глубже поиску не нужно. */
const SEARCH_PER_PAGE = 50

/** Разделы каталога: у каждого своя ручка `/api/tenants` и адрес списка как фолбэк. */
const CATALOG_SECTIONS: ReadonlyArray<{ id: TenantCatalog; listPath: string }> = [
  { id: 'shops', listPath: '/shops' },
  { id: 'cafes', listPath: '/cafes' },
  { id: 'services', listPath: '/services' },
  { id: 'entertainment', listPath: '/entertainment' },
]

/**
 * Индекс глобального поиска из API. Модал поиска ленивый и открывается по клику,
 * поэтому запросы идут только на клиенте и один раз за сессию.
 *
 * Сбой отдельного раздела не роняет поиск: он просто не попадает в индекс.
 * Если недоступны все источники (стенд без бэкенда) — подставляем мок-индекс.
 */
export function useSiteSearch() {
  const api = useApi()
  const hits = ref<SearchHit[]>([])
  const pending = ref(false)
  let loaded = false

  async function load(): Promise<void> {
    if (loaded || pending.value) return

    pending.value = true

    try {
      const results = await Promise.allSettled([
        ...CATALOG_SECTIONS.map((section) => loadCatalog(section.id, section.listPath)),
        loadNews(),
        loadEvents(),
        loadAwards(),
      ])

      const collected = dedupeBySectionTitle(
        results.flatMap((result) => (result.status === 'fulfilled' ? result.value : [])),
      )

      hits.value = collected.length > 0 ? collected : searchMockHits
    } catch {
      /* Неожиданный ответ (не та форма конверта) — поиск не должен оставаться пустым. */
      hits.value = searchMockHits
    } finally {
      pending.value = false
      loaded = true
    }
  }

  async function loadCatalog(catalog: TenantCatalog, listPath: string): Promise<SearchHit[]> {
    const response = await api<ApiEnvelope<CatalogListData>>('/api/tenants', {
      query: { type: catalog },
    })

    return response.data.items.map((item) => ({
      id: `${catalog}-${item.id}`,
      sectionId: catalog,
      title: item.title,
      meta: item.floor,
      to: item.to ?? listPath,
      ...(item.searchTerms?.length ? { searchTerms: item.searchTerms } : {}),
    }))
  }

  async function loadNews(): Promise<SearchHit[]> {
    const response = await api<ApiEnvelope<NewsListData>>('/api/feed', {
      query: { per_page: SEARCH_PER_PAGE },
    })

    return response.data.items.map((item) => ({
      id: `news-${item.id}`,
      sectionId: 'news',
      title: item.title,
      meta: item.tagLabel,
      to: item.to ?? getNewsDetailPath(item.id),
    }))
  }

  async function loadEvents(): Promise<SearchHit[]> {
    const response = await api<ApiEnvelope<EventsListData>>('/api/events', {
      query: { per_page: SEARCH_PER_PAGE },
    })

    return response.data.items.map((item) => ({
      id: `events-${item.id}`,
      sectionId: 'events',
      title: item.title,
      meta: item.dateStart ? `${item.dateStart.day} ${item.dateStart.month}` : '',
      to: item.to ?? getEventDetailPath(item.id),
    }))
  }

  async function loadAwards(): Promise<SearchHit[]> {
    const response = await api<ApiEnvelope<AwardsItem[]>>('/api/awards')

    return response.data.map((item) => ({
      id: `awards-${item.id}`,
      sectionId: 'awards',
      title: item.title,
      meta: item.date,
      to: getAwardsDetailPath(item.id),
    }))
  }

  return { hits, pending, load }
}

/**
 * В каталоге бывают дубли записей (один бренд в двух помещениях) — в выдаче
 * оставляем одно название на раздел, как в мок-индексе.
 */
function dedupeBySectionTitle(hits: SearchHit[]): SearchHit[] {
  const seen = new Set<string>()

  return hits.filter((hit) => {
    const key = `${hit.sectionId}:${hit.title.trim().toLowerCase()}`
    if (seen.has(key)) return false

    seen.add(key)
    return true
  })
}
