import { invalidPayload } from '#shared/api/errors'
import type { CinemaDay, CinemaListData, CinemaSessionGroup } from '#shared/types/cinema'
import type { HomeCinemaFilm } from '#shared/types/home'
import { asRecord, text } from '#shared/utils/apiRecord'
import { parseApiDate } from '#shared/utils/formatApiDate'

/**
 * Ответ Laravel `GET /cinema` → карточки фильмов и расписание раздела «Кино».
 *
 * Карточка — постер, название, жанры и возраст. `sessions` и `days` мапятся для страницы
 * «Кино»: там сетка строится по выбранному дню. Цену, продажу и ссылку на Афишу бэкенд
 * по-прежнему отдаёт, но в карточку они не попадают; без названия, id или постера
 * карточка не выводится.
 */

/** Сколько фильмов выводит лента главной. */
const MAX_ITEMS = 10

/** Предел проката киносуток: на странице «Кино» нужен весь день (в нём 15–20 фильмов). */
const MAX_DAY_ITEMS = 60

/** Подпись жанров, если бэкенд их не прислал. */
const FALLBACK_GENRES = 'Фильм'

/** Возрастные ограничения из макета: остальные значения в тег не выводим. */
const AGE_RATINGS = new Set(['0+', '6+', '12+', '16+', '18+'])

/** Время сеанса `22:00` по Москве — уже в нужном формате. */
const SESSION_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Абсолютный адрес постера: относительный путь на статике вёл бы на домен фронта. */
const POSTER_URL = /^https?:\/\//i

export function parseCinemaResponse(payload: unknown): CinemaListData {
  const data = asRecord(asRecord(payload)?.data)
  const entries = data?.items

  if (!data || !Array.isArray(entries)) throw invalidPayload('Cinema')

  return {
    cityId: optionalIdentifier(data.cityId),
    placeId: optionalIdentifier(data.placeId),
    items: mapFilms(entries),
    days: mapDays(data.days),
  }
}

/** Дни расписания: дата без часов — единственное, что проверяем у дня. Пустой день не выводим. */
function mapDays(value: unknown): CinemaDay[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((entry) => {
    const record = asRecord(entry)
    const date = text(record?.date)
    if (!record || !parseApiDate(date)) return []

    const items = mapFilms(record.items, MAX_DAY_ITEMS)

    return items.length ? [{ date, items }] : []
  })
}

function mapFilms(value: unknown, limit: number = MAX_ITEMS): HomeCinemaFilm[] {
  if (!Array.isArray(value)) return []

  return value.flatMap(mapFilm).slice(0, limit)
}

function mapFilm(entry: unknown): HomeCinemaFilm[] {
  const record = asRecord(entry)
  if (!record) return []

  const id = identifier(record.id)
  const title = text(record.title)
  const posterSrc = posterUrl(record.posterSrc)
  if (!id || !title || !posterSrc) return []

  const ageRating = ageLabel(record.ageRating)
  const sessions = sessionTimes(record.sessions)
  const sessionGroups = mapSessionGroups(record.sessionGroups)
  const description = text(record.description)
  const duration = durationLabel(record.duration ?? record.durationMinutes)
  const country = text(record.country)
  const director = text(record.director)
  const cast = text(record.cast ?? record.actors)

  return [
    {
      id,
      title,
      genres: text(record.genres) || FALLBACK_GENRES,
      posterSrc,
      posterAlt: text(record.posterAlt) || `Постер фильма «${title}»`,
      ...(ageRating ? { ageRating } : {}),
      ...(sessions.length ? { sessions } : {}),
      ...(sessionGroups.length ? { sessionGroups } : {}),
      ...(description ? { description } : {}),
      ...(duration ? { duration } : {}),
      ...(country ? { country } : {}),
      ...(director ? { director } : {}),
      ...(cast ? { cast } : {}),
    },
  ]
}

function identifier(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(Math.trunc(value))

  return text(value)
}

/** id площадки и города: пустое значение — `null`, а не пустая строка контракта. */
function optionalIdentifier(value: unknown): string | null {
  return identifier(value) || null
}

function posterUrl(value: unknown): string {
  const url = text(value)

  return POSTER_URL.test(url) ? url : ''
}

function ageLabel(value: unknown): string {
  const label = text(value)

  return AGE_RATINGS.has(label) ? label : ''
}

function durationLabel(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return `${Math.trunc(value)} мин.`
  }

  const label = text(value)
  if (!label) return ''

  return /\d/.test(label) ? (label.includes('мин') ? label : `${label} мин.`) : label
}

function mapSessionGroups(value: unknown): CinemaSessionGroup[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((entry) => {
    const record = asRecord(entry)
    const label = text(record?.label) || text(record?.format)
    const times = sessionTimes(record?.times ?? record?.sessions)
    if (!label || !times.length) return []

    return [{ label, times }]
  })
}

/** Сеансы дня `["17:35", "18:00"]`: мусор и повторы отбрасываем, порядок бэкенда сохраняем. */
function sessionTimes(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const times = value.flatMap((item) => {
    const time = text(item)

    return SESSION_TIME.test(time) ? [time] : []
  })

  return [...new Set(times)]
}
