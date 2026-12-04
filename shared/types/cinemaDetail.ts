import type { CinemaSessionGroup } from '#shared/types/cinema'
import type { HomeCinemaFilm } from '#shared/types/home'

/** Расписание фильма на один день проката. */
export type CinemaScheduleDay = {
  date: string
  /** «Сегодня», «Завтра» или день недели. */
  title: string
  /** «3 декабря» без года. */
  subtitle: string
  groups: CinemaSessionGroup[]
}

/** Площадка кинотеатра на детальной странице фильма. */
export type CinemaVenueInfo = {
  name: string
  floor: string
  mapUrl: string
  logoSrc: string
  logoAlt: string
  phone?: string
  phoneHref?: string
  hours?: string
  website?: string
  websiteHref?: string
}

/** Детальная страница фильма: карточка, расписание по дням и площадка. */
export type CinemaFilmDetail = HomeCinemaFilm & {
  schedule: CinemaScheduleDay[]
  venue: CinemaVenueInfo
}
