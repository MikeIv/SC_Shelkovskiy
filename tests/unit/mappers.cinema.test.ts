import { describe, expect, it } from 'vitest'
import type { CinemaListData } from '#shared/types/cinema'
import { parseCinemaResponse } from '#shared/utils/mappers/cinema'

/**
 * Ответ Laravel `GET /cinema` → карточки раздела «Кино».
 *
 * Бэкенд отдаёт готовые поля карточки, поэтому маппер проверяет только форму и допустимость
 * значений: без обязательных полей карточка не выводится, а служебные (возраст, сеанс, цена)
 * не попадают в неё из мусора.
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
    ...overrides,
  }
}

function response(items: unknown, extra: Record<string, unknown> = {}): unknown {
  return { data: { cityId: '2', placeId: '125570', items, ...extra } }
}

describe('parseCinemaResponse', () => {
  it('отдаёт карточку с постером, жанрами, возрастом, сеансом и ценой', () => {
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
          creationId: '28309',
          onSale: true,
          ageRating: '18+',
          ticketUrl: 'https://www.afisha.ru/movie/28309',
          sessionTime: '22:00',
          priceFrom: 670,
        },
      ],
    })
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

  it('недопустимые служебные поля отбрасывает, а цену строкой приводит к числу', () => {
    const [item] = parseCinemaResponse(
      response([
        film({
          ageRating: '21+',
          sessionTime: '7:05',
          ticketUrl: 'http://www.afisha.ru/movie/28309',
          priceFrom: '590',
          onSale: 'true',
        }),
        film({ id: 'second', priceFrom: 0 }),
      ]),
    ).items

    expect(item).toMatchObject({ priceFrom: 590 })
    expect(item?.ageRating).toBeUndefined()
    expect(item?.sessionTime).toBeUndefined()
    expect(item?.ticketUrl).toBeUndefined()
    expect(item?.onSale).toBeUndefined()
  })

  it('без жанров и подписи постера подставляет текст по умолчанию', () => {
    const [item] = parseCinemaResponse(
      response([film({ title: 'Холоп 3', genres: ' ', posterAlt: '' })]),
    ).items

    expect(item?.genres).toBe('Фильм')
    expect(item?.posterAlt).toBe('Постер фильма «Холоп 3»')
  })

  it('обрезает ленту до десяти фильмов', () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      film({ id: String(index), title: `Фильм ${index}` }),
    )

    expect(parseCinemaResponse(response(entries)).items).toHaveLength(10)
  })

  it('числовые id и цена становятся строкой и целым числом', () => {
    const [item] = parseCinemaResponse(
      response([film({ id: 28_309, creationId: 28_309, priceFrom: 669.6 })]),
    ).items

    expect(item).toMatchObject({ id: '28309', creationId: '28309', priceFrom: 670 })
  })

  it('без города и площадки отдаёт null — виджет покупки не соберётся', () => {
    const data = parseCinemaResponse(response([], { cityId: null, placeId: '' }))

    expect(data.cityId).toBeNull()
    expect(data.placeId).toBeNull()
  })

  it('без списка фильмов или конверта — ошибка контракта, а не пустая лента', () => {
    expect(() => parseCinemaResponse({ data: { cityId: '2' } })).toThrowError(
      'Cinema API payload is invalid',
    )
    expect(() => parseCinemaResponse({ data: [] })).toThrowError('Cinema API payload is invalid')
    expect(() => parseCinemaResponse({})).toThrowError('Cinema API payload is invalid')
  })
})
