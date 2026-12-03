import type { CatalogCardItem } from '#shared/types/catalog'
import type { SearchHit, SearchSectionId } from '#shared/types/search'
import { getNewsDetailPath } from '#shared/utils/newsPath'
import { getAwardsDetailPath } from '#shared/utils/awardsPath'
import { getEventDetailPath } from '#shared/utils/eventsPath'
import { awardsItems } from '~/data/awardsPage'
import { cafesCatalogItems } from '~/data/cafesCatalogItems'
import { entertainmentCatalogItems } from '~/data/entertainmentCatalogItems'
import { eventsAfishaItems } from '~/data/eventsItems'
import { newsCatalogItems } from '~/data/newsCatalogItems'
import { servicesCatalogItems } from '~/data/servicesCatalogItems'
import { shopsCatalogItems } from '~/data/shopsCatalogItems'

function uniqueByKey<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>()

  return items.filter((item) => {
    const key = keyOf(item)
    if (seen.has(key)) {
      return false
    }

    seen.add(key)
    return true
  })
}

function catalogHits(
  sectionId: SearchSectionId,
  items: CatalogCardItem[],
  listPath: string,
): SearchHit[] {
  return uniqueByKey(items, (item) => item.title.trim().toLowerCase()).map((item) => ({
    id: `${sectionId}-${item.id}`,
    sectionId,
    title: item.title,
    meta: item.floor,
    to: item.to ?? listPath,
  }))
}

/**
 * Мок индекса поиска: подставляется, когда источники API недоступны
 * (стенд без бэкенда), как моки остальных разделов.
 */
export const searchMockHits: SearchHit[] = [
  ...catalogHits('shops', shopsCatalogItems, '/shops'),
  ...catalogHits('cafes', cafesCatalogItems, '/cafes'),
  ...catalogHits('services', servicesCatalogItems, '/services'),
  ...catalogHits('entertainment', entertainmentCatalogItems, '/entertainment'),
  ...uniqueByKey(
    newsCatalogItems.map((item) => ({
      id: `news-${item.id}`,
      sectionId: 'news' as const,
      title: item.title,
      meta: item.tagLabel,
      to: item.to ?? getNewsDetailPath(item.id),
    })),
    (item) => item.title.trim().toLowerCase(),
  ),
  ...eventsAfishaItems.map((item) => ({
    id: `events-${item.id}`,
    sectionId: 'events' as const,
    title: item.title,
    meta: item.dateStart ? `${item.dateStart.day} ${item.dateStart.month}` : '',
    to: item.to ?? getEventDetailPath(item.id),
  })),
  ...awardsItems.map((item) => ({
    id: `awards-${item.id}`,
    sectionId: 'awards' as const,
    title: item.title,
    meta: item.date,
    to: getAwardsDetailPath(item.id),
  })),
]

export const searchEmptyMessage = 'По вашему запросу ничего не найдено'
