/** Режим схемы на странице `/map`. */
export type SchemeMode = 'mall' | 'parking'

/** Статус помещения на схеме. */
export type SchemeUnitStatus = 'open' | 'coming-soon'

/** Вид удобства на схеме; код совпадает с `amenity_types[].code` из `GET /map`. */
export type SchemeAmenityCode =
  'toilet' | 'mother-child' | 'cloakroom' | 'atm' | 'entrance' | 'parking' | 'elevator' | 'charging'

/** Вид удобства: подпись и иконка для чипа-фильтра. */
export type SchemeAmenityType = {
  code: SchemeAmenityCode
  label: string
  /** Имя иконки `UIcon`, например `local:toilet`. */
  icon: string
}

/** Точка удобства в координатах подложки этажа (viewBox). */
export type SchemeAmenity = {
  id: string
  code: SchemeAmenityCode
  x: number
  y: number
  /** Уточнение точки: название банка, номер входа; нет — подпись вида. */
  label?: string
  /** Метка меньше обычной: точки стоят плотно и обычный размер их перекрывает. */
  compact?: boolean
}

/**
 * Плашка вида, нарисованная в подложке этажа: метка меняет её фон, как помещение
 * арендатора, вместо кружка поверх значка. Размеры — в координатах viewBox плана.
 */
export type SchemeAmenityPlate = {
  /** Сторона квадратной плашки. */
  size: number
  /** Скругление углов плашки. */
  radius: number
}

/** Маркер удобства, готовый к выводу на схеме: точка плюс подпись и иконка вида. */
export type SchemeAmenityMarker = SchemeAmenity & {
  label: string
  icon: string
  /** Есть плашка в подложке — метка красит её фон и не рисует значок. */
  plate?: SchemeAmenityPlate
}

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
  /** Точки удобств: туалеты, банкоматы, входы и т.п. */
  amenities?: SchemeAmenity[]
}

/** Контент страницы «Схема» до контракта API. */
export type SchemePageContent = {
  title: string
  searchPlaceholder: string
  modes: Array<{ id: SchemeMode; label: string }>
  /** Виды удобств для ряда фильтров под схемой: свои на каждом режиме. */
  amenityTypes: Record<SchemeMode, SchemeAmenityType[]>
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
  /** Категория из каталога; нет — под названием не показывается. */
  category?: string
  /** Страница арендатора; нет — кнопка-стрелка не показывается. */
  to?: string
}
