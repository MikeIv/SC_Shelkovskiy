import type { ApiEnvelope } from '#shared/types/api'
import type { HomeGalleryAlbum } from '#shared/types/home'
import { homeGalleryItems } from '~/data/homeGalleryItems'

/** Весь раздел галереи одним запросом (на стенде альбомов немного). */
const PER_PAGE = 50

/**
 * Страница `/gallery`: `GET /api/gallery` — карточки; фото альбома — `GET /api/gallery/{slug}`.
 *
 * Ошибка запроса — карточки мока главной; пустой успешный ответ остаётся пустым.
 */
export function useGallery() {
  const result = useApiData<ApiEnvelope<HomeGalleryAlbum[]>>(
    `/api/gallery?page=1&per_page=${PER_PAGE}`,
    () => ({ data: [...homeGalleryItems] }),
  )

  const items = computed(() => result.data.value.data)

  return {
    items,
    isFallback: result.isFallback,
    error: result.error,
    pending: result.pending,
    refresh: result.refresh,
  }
}
