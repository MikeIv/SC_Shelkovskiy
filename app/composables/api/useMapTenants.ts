import type { ApiEnvelope } from '#shared/types/api'
import type { CatalogCardItem, CatalogListData } from '#shared/types/catalog'
import type { TenantCatalog } from '#shared/types/tenantDetail'
import { cafesCatalogItems } from '~/data/cafesCatalogItems'
import { entertainmentCatalogItems } from '~/data/entertainmentCatalogItems'
import { mergeTenantCatalog } from '~/data/schemeTenants'
import { servicesCatalogItems } from '~/data/servicesCatalogItems'
import { shopsCatalogItems } from '~/data/shopsCatalogItems'

/**
 * Арендаторы всех разделов каталога для попапа схемы.
 *
 * Живой `/api/tenants` не пагинирует и отдаёт раздел целиком, а логотип, категорию
 * и адрес страницы берём из той же карточки, что и каталог: так попап схемы
 * совпадает со страницей арендатора. Если раздела нет в API, остаются моки,
 * а известные по мокам бренды продолжают работать.
 */
const fallbacks: Record<TenantCatalog, CatalogCardItem[]> = {
  shops: shopsCatalogItems,
  cafes: cafesCatalogItems,
  services: servicesCatalogItems,
  entertainment: entertainmentCatalogItems,
}

export function useMapTenants() {
  const shops = useApiFetch<ApiEnvelope<CatalogListData>>('/api/tenants?type=shops')
  const cafes = useApiFetch<ApiEnvelope<CatalogListData>>('/api/tenants?type=cafes')
  const services = useApiFetch<ApiEnvelope<CatalogListData>>('/api/tenants?type=services')
  const entertainment = useApiFetch<ApiEnvelope<CatalogListData>>('/api/tenants?type=entertainment')

  const items = computed((): CatalogCardItem[] =>
    mergeTenantCatalog([
      shops.data.value?.data.items ?? [],
      fallbacks.shops,
      cafes.data.value?.data.items ?? [],
      fallbacks.cafes,
      services.data.value?.data.items ?? [],
      fallbacks.services,
      entertainment.data.value?.data.items ?? [],
      fallbacks.entertainment,
    ]),
  )

  return { items }
}
