/** Режим схемы на странице `/map`. */
export type SchemeMode = 'mall' | 'parking'

/** Статус помещения на схеме. */
export type SchemeUnitStatus = 'open' | 'coming-soon'

/** Габарит помещения в координатах этажа (viewBox). */
export type SchemeUnitBBox = {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Помещение / арендатор на схеме.
 * Геометрия — SVG path в координатах этажа (`SchemeFloorPlan.width`×`height`);
 * при переходе на API доли 0..1 конвертируются в path тем же способом.
 */
export type SchemeUnit = {
  id: string
  name: string
  /** Замкнутый контур помещения в координатах этажа. */
  path: string
  /** Габарит помещения — для прокрутки к нему на мобильной схеме. */
  bbox: SchemeUnitBBox
  status: SchemeUnitStatus
  /**
   * Номер подиума из карточки каталога. Различает точки с одинаковым названием
   * на одном этаже: по нему ссылка `/map?tenant=…` находит нужное помещение.
   */
  podium?: string
}

/** Схема одного этажа (мок / будущий ответ API). */
export type SchemeFloorPlan = {
  id: string
  label: string
  /** Ширина координатного пространства (viewBox). */
  width: number
  /** Высота координатного пространства (viewBox). */
  height: number
  /** Подложка схемы: SVG-план этажа. */
  backgroundSrc: string
  backgroundAlt: string
  /** Кликабельные помещения; пусто — статичная схема этажа. */
  units: SchemeUnit[]
}

/** Контент страницы «Схема» до контракта API. */
export type SchemePageContent = {
  title: string
  searchPlaceholder: string
  modes: Array<{ id: SchemeMode; label: string }>
  mallFloors: SchemeFloorPlan[]
  parkingFloors: SchemeFloorPlan[]
  defaultMallFloorId: string
  defaultParkingFloorId: string
}

/** Данные карточки-попапа арендатора. */
export type SchemeUnitInfo = {
  id: string
  name: string
  /** Подпись этажа: «2 этаж», «-2 этаж». */
  floorLabel: string
  status: SchemeUnitStatus
  /** Логотип бренда; нет — заглушка. */
  logoSrc?: string
  logoAlt?: string
  /** Страница арендатора; нет — кнопка-стрелка не показывается. */
  to?: string
}
