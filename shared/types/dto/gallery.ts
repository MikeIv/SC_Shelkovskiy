import type { ApiListMeta } from '#shared/types/api'

/**
 * Элемент альбома `items[]`: фото или видео.
 * У фото `src` — картинка; у видео `src` — ссылка на плеер Rutube, а `preview` — обложка.
 */
export type GalleryItemDto = {
  type: string | null
  src: string | null
  preview: string | null
}

/**
 * Тело `GET /gallery`: карточки альбомов (без `items`), пагинация — `meta`.
 * Элементы списка маппер читает как `unknown` — те же поля, что у превью на главной.
 */
export type GalleryListResponseDto = {
  data: unknown[]
  meta?: ApiListMeta
}

/**
 * Тело `GET /gallery/{slug}`.
 * `photos_count` считает только фото — у альбома с одним видео он нулевой, а `has_video` истинный.
 */
export type GalleryAlbumResponseDto = {
  data: {
    slug: string | null
    title: string | null
    date: string | null
    cover: string | null
    photos_count: number | null
    has_video: boolean | null
    items: GalleryItemDto[]
  }
}
