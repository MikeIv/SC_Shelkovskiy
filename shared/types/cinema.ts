import type { HomeCinemaFilm } from '#shared/types/home'

/** Сеансы одного формата показа. */
export type CinemaSessionGroup = {
  label: string
  times: string[]
}

/** Киносутки расписания: дата и те же карточки фильмов, что в `items`, с сеансами этого дня. */
export type CinemaDay = {
  /** `YYYY-MM-DD`; сеансы после полуночи до 05:59 относятся к этой дате. */
  date: string
  items: HomeCinemaFilm[]
}

/**
 * Ответ `/api/cinema`: фильмы, которые идут в кинотеатре ТРЦ, расписание на 7 дней
 * и идентификаторы Афиши для запасного встроенного расписания (`cityId` / `placeId`).
 */
export type CinemaListData = {
  /** id города Афиши — `cityId` виджета. */
  cityId: string | null
  /** id площадки Афиши — фильтр расписания в виджете (`placeId`). */
  placeId: string | null
  /** Ближайшие киносутки плоским списком; остаётся для запросов без `days`. */
  items: HomeCinemaFilm[]
  /** Дни расписания: порядок — как пришёл от API, не пересортируем. */
  days: CinemaDay[]
}
