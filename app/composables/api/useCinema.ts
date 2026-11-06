import type { ApiEnvelope } from '#shared/types/api'
import type { CinemaListData } from '#shared/types/cinema'
import { homeCinemaItems } from '~/data/homeCinemaItems'

/**
 * Кино на главной: `GET /api/cinema` — карточки расписания кинотеатра ТРЦ.
 *
 * Контракт один на оба режима данных: в прокси-режиме запрос идёт в свою ручку Nitro,
 * на статическом стенде — прямо в Laravel. Сбой API подменяется моками
 * `homeCinemaItems` и ярлыком «Демо-данные», как у остальных секций главной.
 */
export function useCinema() {
  const result = useApiData<ApiEnvelope<CinemaListData>>('/api/cinema', () => ({
    data: { cityId: null, placeId: null, items: [...homeCinemaItems] },
  }))

  const data = computed(() => result.data.value.data)

  return {
    items: computed(() => data.value.items),
    cityId: computed(() => data.value.cityId),
    placeId: computed(() => data.value.placeId),
    isDemo: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}
