import type { ApiEnvelope } from '#shared/types/api'
import type { CinemaListData } from '#shared/types/cinema'
import type { CinemaFilmDetail } from '#shared/types/cinemaDetail'
import { buildCinemaFilmDetail } from '#shared/utils/buildCinemaFilmDetail'
import { getDemoCinemaFilmDetail } from '~/data/cinemaFilmDetails'
import { cinemaVenue } from '~/data/cinemaVenue'
import { markDemoData, unmarkDemoData } from '~/composables/useDemoData'

/**
 * Детальная страница фильма: данные из `GET /api/cinema` и расписание по дням.
 * Отдельной ручки у Laravel пока нет — ищем фильм в списке и `days`. Сбой API —
 * демо-карточка из `homeCinemaItems`, если id известен моку.
 */
export async function useCinemaFilm(id: string) {
  const source = '/api/cinema'

  const result = await useApiFetch<ApiEnvelope<CinemaListData>>(source)

  const usesDemo = computed(() => result.error.value != null || result.data.value?.data == null)

  const item = computed<CinemaFilmDetail | null>(() => {
    if (usesDemo.value) return getDemoCinemaFilmDetail(id)

    const payload = result.data.value?.data
    if (!payload) return null

    return buildCinemaFilmDetail(id, {
      items: payload.items,
      days: payload.days,
      venue: cinemaVenue,
    })
  })

  watch(
    usesDemo,
    (demoUsed) => {
      if (demoUsed) markDemoData(source)
      else unmarkDemoData(source)
    },
    { immediate: true },
  )

  return {
    item,
    usesDemo,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}
