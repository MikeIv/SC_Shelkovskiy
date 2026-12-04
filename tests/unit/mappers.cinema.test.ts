import { describe, expect, it } from 'vitest'
import type { CinemaListData } from '#shared/types/cinema'
import { parseCinemaResponse } from '#shared/utils/mappers/cinema'

/**
 * Ответ Laravel `GET /cinema` → карточки и расписание раздела «Кино».
 *
 * Витрина показывает только расписание, поэтому в карточку попадают `sessions`, а цена,
 * продажа и ссылка на Афишу из ответа — нет. Без обязательных полей карточка не выводится.
 */

function film(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: '28309',
    title: 'Сумерки. Сага. Новолуние',
    genres: 'Триллер, Фэнтези, Фильмы',
    posterSrc: 'https://schelkovsky-backend-main.grandfs-develop.ru/storage/cinema/28309.jpg',
    posterAlt: 'Постер фильма «Сумерки. Сага. Новолуние»',
    ageRating: '18+',
    creationId: '28309',
    onSale: true,
    ticketUrl: 'https://www.afisha.ru/movie/28309',
    sessionTime: '22:00',
    priceFrom: 670,
    sessions: ['18:00', '18:30', '21:15'],
    ...overrides,
  }
}

function response(items: unknown, extra: Record<string, unknown> = {}): unknown {
  return { data: { cityId: '2', placeId: '125570', items, ...extra } }
}

describe('parseCinemaResponse', () => {
  it('отдаёт карточку с постером, жанрами, возрастом и сеансами дня', () => {
    expect(parseCinemaResponse(response([film()]))).toEqual<CinemaListData>({
      cityId: '2',
      placeId: '125570',
      items: [
        {
          id: '28309',
          title: 'Сумерки. Сага. Новолуние',
          genres: 'Триллер, Фэнтези, Фильмы',
          posterSrc: 'https://schelkovsky-backend-main.grandfs-develop.ru/storage/cinema/28309.jpg',
          posterAlt: 'Постер фильма «Сумерки. Сага. Новолуние»',
          ageRating: '18+',
          sessions: ['18:00', '18:30', '21:15'],
        },
      ],
      days: [],
    })
  })

  it('не переносит в карточку цену, продажу, ссылку и ближайший сеанс', () => {
    const [item] = parseCinemaResponse(response([film()])).items

    expect(item).not.toHaveProperty('priceFrom')
    expect(item).not.toHaveProperty('ticketUrl')
    expect(item).not.toHaveProperty('creationId')
    expect(item).not.toHaveProperty('onSale')
    expect(item).not.toHaveProperty('sessionTime')
  })

  it('без id, названия или постера карточку не выводит', () => {
    const broken = [
      film({ id: '' }),
      film({ title: '  ' }),
      film({ posterSrc: '' }),
      film({ posterSrc: '/storage/cinema/28309.jpg' }),
      null,
      'мусор',
    ]

    expect(parseCinemaResponse(response(broken)).items).toEqual([])
  })

  it('недопустимый возраст отбрасывает, а мусор в сеансах — нет', () => {
    const [item] = parseCinemaResponse(
      response([
        film({
          ageRating: '21+',
          sessions: ['7:05', '18:00', ' 19:10 ', '18:00', null],
        }),
      ]),
    ).items

    expect(item?.ageRating).toBeUndefined()
    expect(item?.sessions).toEqual(['18:00', '19:10'])
  })

  it('без жанров, подписи постера и сеансов подставляет только текст по умолчанию', () => {
    const [item] = parseCinemaResponse(
      response([film({ title: 'Холоп 3', genres: ' ', posterAlt: '', sessions: [] })]),
    ).items

    expect(item?.genres).toBe('Фильм')
    expect(item?.posterAlt).toBe('Постер фильма «Холоп 3»')
    expect(item?.sessions).toBeUndefined()
  })

  it('обрезает ленту главной до десяти фильмов', () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      film({ id: String(index), title: `Фильм ${index}` }),
    )

    expect(parseCinemaResponse(response(entries)).items).toHaveLength(10)
  })

  it('день расписания не обрезается до десяти фильмов', () => {
    const entries = Array.from({ length: 20 }, (_, index) =>
      film({ id: String(index), title: `Фильм ${index}` }),
    )

    const days = [{ date: '2026-12-04', items: entries }]

    expect(parseCinemaResponse(response([], { days })).days[0]?.items).toHaveLength(20)
  })

  it('у дня свой жёсткий предел — шестьдесят фильмов', () => {
    const entries = Array.from({ length: 70 }, (_, index) =>
      film({ id: String(index), title: `Фильм ${index}` }),
    )

    const days = [{ date: '2026-12-04', items: entries }]

    expect(parseCinemaResponse(response([], { days })).days[0]?.items).toHaveLength(60)
  })

  it('сеансы дня доезжают вместе с фильмом', () => {
    const days = [{ date: '2026-12-04', items: [film({ sessions: ['10:00', '21:15'] })] }]

    expect(parseCinemaResponse(response([], { days })).days[0]?.items[0]?.sessions).toEqual([
      '10:00',
      '21:15',
    ])
  })

  it('числовой id становится строкой', () => {
    const [item] = parseCinemaResponse(response([film({ id: 28_309 })])).items

    expect(item?.id).toBe('28309')
  })

  it('дни расписания сохраняют порядок API, пустые и битые — пропускает', () => {
    const days = [
      { date: '2026-12-03', items: [film({ id: 'today' }), film({ id: 'today-second' })] },
      { date: '2026-13-40', items: [film({ id: 'broken-date' })] },
      { date: '2026-12-04', items: [] },
      { date: '2026-12-05', items: [film({ id: 'next' })] },
      'мусор',
    ]

    const mapped = parseCinemaResponse(response([], { days })).days

    expect(mapped.map((day) => day.date)).toEqual(['2026-12-03', '2026-12-05'])
    expect(mapped[0]?.items.map((item) => item.id)).toEqual(['today', 'today-second'])
  })

  it('без города и площадки отдаёт null — виджет расписания не соберётся', () => {
    const data = parseCinemaResponse(response([], { cityId: null, placeId: '' }))

    expect(data.cityId).toBeNull()
    expect(data.placeId).toBeNull()
  })

  it('без `days` отдаёт пустой список дней, а не ошибку', () => {
    const data = parseCinemaResponse(response([film()], { days: null }))

    expect(data.days).toEqual([])
    expect(data.items).toHaveLength(1)
  })

  it('без списка фильмов или конверта — ошибка контракта, а не пустая лента', () => {
    expect(() => parseCinemaResponse({ data: { cityId: '2' } })).toThrowError(
      'Cinema API payload is invalid',
    )
    expect(() => parseCinemaResponse({ data: [] })).toThrowError('Cinema API payload is invalid')
    expect(() => parseCinemaResponse({})).toThrowError('Cinema API payload is invalid')
  })
})
