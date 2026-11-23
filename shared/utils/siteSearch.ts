import type { SearchHit, SearchResultGroup, SearchSectionId } from '#shared/types/search'
import type { SearchEntry } from '#shared/utils/searchText'
import { buildSearchEntry, buildSearchQuery, searchQueryScore } from '#shared/utils/searchText'

/** Порядок разделов в выдаче (как в ТЗ). */
const SEARCH_SECTIONS: ReadonlyArray<{ id: SearchSectionId; label: string }> = [
  { id: 'shops', label: 'Магазины' },
  { id: 'cafes', label: 'Кафе и рестораны' },
  { id: 'services', label: 'Услуги' },
  { id: 'entertainment', label: 'Спорт и развлечения' },
  { id: 'news', label: 'Новости и акции' },
  { id: 'events', label: 'Мероприятия' },
  { id: 'awards', label: 'Награды' },
]

export type SiteSearchIndexEntry = {
  hit: SearchHit
  entry: SearchEntry
}

/** Индекс выдачи: записи нормализуются один раз после загрузки источников. */
export type SiteSearchIndex = readonly SiteSearchIndexEntry[]

export function buildSiteSearchIndex(hits: readonly SearchHit[]): SiteSearchIndex {
  return hits.map((hit) => ({
    hit,
    /* Ищем и по названию, и по серому тексту: «3 этаж», «акция», дата. */
    entry: buildSearchEntry([hit.title, hit.meta, ...(hit.searchTerms ?? [])]),
  }))
}

/**
 * Фильтрует индекс и группирует по разделам: разделы — в порядке ТЗ,
 * внутри раздела — по точности совпадения.
 */
export function searchSite(index: SiteSearchIndex, query: string): SearchResultGroup[] {
  const parsed = buildSearchQuery(query)
  if (!parsed) return []

  const scored = index.flatMap(({ hit, entry }) => {
    const score = searchQueryScore(entry, parsed)

    return score > 0 ? [{ hit, score }] : []
  })

  if (scored.length === 0) return []

  scored.sort((a, b) => b.score - a.score)

  const buckets = new Map<SearchSectionId, SearchHit[]>()

  for (const { hit } of scored) {
    const bucket = buckets.get(hit.sectionId)

    if (bucket) {
      bucket.push(hit)
    } else {
      buckets.set(hit.sectionId, [hit])
    }
  }

  return SEARCH_SECTIONS.flatMap(({ id, label }) => {
    const items = buckets.get(id)
    return items?.length ? [{ id, label, items }] : []
  })
}
