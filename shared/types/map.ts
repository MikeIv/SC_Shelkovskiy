/** Точка на карте: подпись маркера, адрес и координаты. */
export type MapPlace = {
  title: string
  address: string
  /** Координаты [долгота, широта] — формат JS API Яндекс.Карт 3.0. */
  coordinates: [number, number]
}

/** Способ проезда — параметр `rtt` ссылки на маршрут в Яндекс.Картах. */
export type YandexRouteMode = 'auto' | 'mt' | 'pd'
