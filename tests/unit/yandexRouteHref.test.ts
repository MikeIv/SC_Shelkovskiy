import { describe, expect, it } from 'vitest'
import { getYandexRouteHref } from '#shared/utils/yandexRouteHref'

const place = {
  title: 'ТРЦ «Щёлковский»',
  address: 'Москва, Щёлковское шоссе, 75',
  coordinates: [37.79985, 55.81144] as [number, number],
}

/** Параметры собранной ссылки: `URL` сам раскодирует `rtext`. */
function searchParams(href: string) {
  return new URL(href).searchParams
}

describe('getYandexRouteHref', () => {
  it('ставит концом маршрута адрес, а не координаты', () => {
    expect(searchParams(getYandexRouteHref(place)).get('rtext')).toBe(
      '~Москва, Щёлковское шоссе, 75',
    )
  })

  it('по умолчанию строит маршрут на авто', () => {
    expect(searchParams(getYandexRouteHref(place)).get('rtt')).toBe('auto')
  })

  it('прокидывает способ проезда', () => {
    expect(searchParams(getYandexRouteHref(place, 'mt')).get('rtt')).toBe('mt')
    expect(searchParams(getYandexRouteHref(place, 'pd')).get('rtt')).toBe('pd')
  })

  it('обрезает пробелы вокруг адреса', () => {
    const padded = { ...place, address: '  Москва, Щёлковское шоссе, 75  ' }

    expect(searchParams(getYandexRouteHref(padded)).get('rtext')).toBe(
      '~Москва, Щёлковское шоссе, 75',
    )
  })

  it('без адреса откатывается на координаты в порядке «широта,долгота»', () => {
    const withoutAddress = { ...place, address: '   ' }

    expect(searchParams(getYandexRouteHref(withoutAddress)).get('rtext')).toBe('~55.81144,37.79985')
  })
})
