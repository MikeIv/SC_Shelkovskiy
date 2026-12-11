import type { ApiEnvelope } from '#shared/types/api'
import type { CatalogListData } from '#shared/types/catalog'
import type { TenantCatalog } from '#shared/types/tenantDetail'
import { markDemoData, unmarkDemoData } from '~/composables/useDemoData'
import { cafesCatalogItems } from '~/data/cafesCatalogItems'
import { entertainmentCatalogItems } from '~/data/entertainmentCatalogItems'
import { servicesCatalogItems } from '~/data/servicesCatalogItems'
import { shopsCatalogItems } from '~/data/shopsCatalogItems'

const FALLBACK_ITEMS = {
  shops: shopsCatalogItems,
  cafes: cafesCatalogItems,
  services: servicesCatalogItems,
  entertainment: entertainmentCatalogItems,
} as const satisfies Record<TenantCatalog, CatalogListData['items']>

/**
 * Список раздела каталога. Стор резолвится до `await`: после него теряется контекст Pinia.
 * Пустой `NUXT_API_UPSTREAM` (ошибка прокси) оставляет мок этого раздела.
 *
 * `category` — slug из `meta.filters.categories`: выбор категории фильтрует API, потому что
 * карточка отдаёт только основную категорию арендатора, а в админке у бренда есть ещё набор
 * «все категории». Клиент такое совпадение не восстановит, а счётчики `meta.filters`
 * считаются по всему разделу — им соответствует именно серверная выдача.
 */
export async function useCatalog(catalog: TenantCatalog, category?: MaybeRefOrGetter<string>) {
  const store = useCatalogStore()
  const fallbackData = fallbackSection(catalog)
  const source = computed(() => {
    const selected = category ? String(toValue(category)).trim() : ''

    return selected
      ? `/api/tenants?type=${catalog}&category=${encodeURIComponent(selected)}`
      : `/api/tenants?type=${catalog}`
  })
  const result = await useApiFetch<ApiEnvelope<CatalogListData>>(source)

  const isFallback = computed(() => result.error.value != null || result.data.value == null)

  const data = computed<CatalogListData>(() => {
    if (isFallback.value || result.data.value == null) return fallbackData
    return result.data.value.data
  })

  watch(
    [data, isFallback],
    () => {
      store.apply(catalog, data.value, isFallback.value)

      /** Пустой успешный ответ — это данные API; демо считаем только подмену при сбое. */
      if (isFallback.value) markDemoData(source.value)
      else unmarkDemoData(source.value)
    },
    { immediate: true },
  )

  return {
    data,
    isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}

function fallbackSection(catalog: TenantCatalog): CatalogListData {
  const items = FALLBACK_ITEMS[catalog]

  return {
    items,
    filters: { categories: [], floors: [] },
    total: items.length,
  }
}
