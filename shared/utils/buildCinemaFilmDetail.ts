import type { CinemaDay, CinemaSessionGroup } from '#shared/types/cinema'
import type {
  CinemaFilmDetail,
  CinemaScheduleDay,
  CinemaVenueInfo,
} from '#shared/types/cinemaDetail'
import type { HomeCinemaFilm } from '#shared/types/home'
import { formatApiDate, parseApiDate } from '#shared/utils/formatApiDate'
import { formatIsoDate } from '#shared/utils/weekdayIndex'

const MOSCOW = 'Europe/Moscow'

const WEEKDAYS = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
] as const

function isoFromParts(parts: { year: number; month: number; day: number }): string {
  const month = String(parts.month).padStart(2, '0')
  const day = String(parts.day).padStart(2, '0')
  return `${parts.year}-${month}-${day}`
}

function addCalendarDays(iso: string, delta: number): string | undefined {
  const parts = parseApiDate(iso)
  if (!parts) return undefined

  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + delta))

  return isoFromParts({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  })
}

function scheduleDayTitle(date: string, now = new Date()): string {
  const today = formatIsoDate(MOSCOW, now)
  const tomorrow = addCalendarDays(today, 1)

  if (date === today) return 'Сегодня'
  if (tomorrow && date === tomorrow) return 'Завтра'

  const parts = parseApiDate(date)
  if (!parts) return ''

  const weekdayIndex = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()

  return WEEKDAYS[weekdayIndex] ?? ''
}

function sessionGroupsForFilm(film: HomeCinemaFilm): CinemaSessionGroup[] {
  const groups = film.sessionGroups?.filter((group) => group.times.length)
  if (groups?.length) return groups

  if (!film.sessions?.length) return []

  return [{ label: '2D', times: film.sessions }]
}

function buildScheduleDays(
  filmId: string,
  days: CinemaDay[],
  fallbackFilm?: HomeCinemaFilm,
): CinemaScheduleDay[] {
  const rows = days.flatMap((day) => {
    const film = day.items.find((entry) => entry.id === filmId)
    const groups = film ? sessionGroupsForFilm(film) : []
    if (!groups.length) return []

    return [
      {
        date: day.date,
        title: scheduleDayTitle(day.date),
        subtitle: formatApiDate(day.date),
        groups,
      },
    ]
  })

  if (rows.length) return rows

  if (!fallbackFilm?.sessions?.length) return []

  const groups = sessionGroupsForFilm(fallbackFilm)

  return groups.length
    ? [
        {
          date: '',
          title: 'Сеансы',
          subtitle: '',
          groups,
        },
      ]
    : []
}

/**
 * Собирает детальную карточку из списка проката: метаданные фильма, контакты площадки
 * и расписание по дням, где фильм есть в `days`.
 */
export function buildCinemaFilmDetail(
  filmId: string,
  options: {
    items: HomeCinemaFilm[]
    days: CinemaDay[]
    venue: CinemaVenueInfo
  },
): CinemaFilmDetail | null {
  const listed = options.items.find((film) => film.id === filmId)
  const scheduled = options.days.flatMap((day) => day.items).find((film) => film.id === filmId)
  const film = listed ?? scheduled

  if (!film) return null

  return {
    ...film,
    schedule: buildScheduleDays(filmId, options.days, film),
    venue: options.venue,
  }
}
