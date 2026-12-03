import type { MapPlace, YandexRouteMode } from '#shared/types/map'

/**
 * Ссылка на маршрут до точки в Яндекс.Картах: конец маршрута уже в ссылке,
 * пользователю остаётся указать, откуда он едет.
 *
 * Конец отдаём адресом, а не координатами: по координате Карты подписывают точку
 * обратным геокодированием топонимом («3-й микрорайон»), по адресу — домом.
 * Координаты идут запасным вариантом в порядке Карт — «широта,долгота».
 */
export function getYandexRouteHref(place: MapPlace, rtt: YandexRouteMode = 'auto'): string {
  const [lng, lat] = place.coordinates
  const destination = place.address.trim() || `${lat},${lng}`

  return `https://yandex.ru/maps/?rtext=~${encodeURIComponent(destination)}&rtt=${rtt}`
}
