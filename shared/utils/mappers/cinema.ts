import { invalidPayload } from '#shared/api/errors'
import type { CinemaListData } from '#shared/types/cinema'
import type { HomeCinemaFilm } from '#shared/types/home'
import { asRecord, text } from '#shared/utils/apiRecord'

/**
 * Ответ Laravel `GET /cinema` → карточки раздела «Кино» на главной.
 *
 * Данные для карточек готовит бэкенд: расписание кинотеатра приходит уже разобранным
 * (см. `CinemaListData`). Здесь остаётся проверка формы и приведение значений — без названия,
 * id или постера карточка не выводится, а служебные поля (возраст, сеанс, цена, продажа)
 * попадают в неё только в допустимом виде.
 */

/** Сколько фильмов показывает лента на главной: весь прокат смотрит «Смотреть все». */
const MAX_ITEMS = 10

/** Подпись жанров, если бэкенд их не прислал. */
const FALLBACK_GENRES = 'Фильм'

/** Возрастные ограничения из макета: остальные значения в тег не выводим. */
const AGE_RATINGS = new Set(['0+', '6+', '12+', '16+', '18+'])

/** Время ближайшего сеанса `22:00` по Москве — уже в нужном формате. */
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
    items: entries.flatMap(mapFilm).slice(0, MAX_ITEMS),
  }
}

function mapFilm(entry: unknown): HomeCinemaFilm[] {
  const record = asRecord(entry)
  if (!record) return []

  const id = identifier(record.id)
  const title = text(record.title)
  const posterSrc = posterUrl(record.posterSrc)
  if (!id || !title || !posterSrc) return []

  const creationId = identifier(record.creationId)
  const ageRating = ageLabel(record.ageRating)
  const ticketUrl = ticketLink(record.ticketUrl)
  const sessionTime = sessionLabel(record.sessionTime)
  const price = priceFrom(record.priceFrom)

  return [
    {
      id,
      title,
      genres: text(record.genres) || FALLBACK_GENRES,
      posterSrc,
      posterAlt: text(record.posterAlt) || `Постер фильма «${title}»`,
      ...(creationId ? { creationId } : {}),
      ...(record.onSale === true ? { onSale: true } : {}),
      ...(ageRating ? { ageRating } : {}),
      ...(ticketUrl ? { ticketUrl } : {}),
      ...(sessionTime ? { sessionTime } : {}),
      ...(price !== undefined ? { priceFrom: price } : {}),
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

function ticketLink(value: unknown): string {
  const url = text(value)

  return url.startsWith('https://') ? url : ''
}

function sessionLabel(value: unknown): string {
  const time = text(value)

  return SESSION_TIME.test(time) ? time : ''
}

function priceFrom(value: unknown): number | undefined {
  const price = typeof value === 'number' ? value : Number(text(value))

  return Number.isFinite(price) && price > 0 ? Math.round(price) : undefined
}
