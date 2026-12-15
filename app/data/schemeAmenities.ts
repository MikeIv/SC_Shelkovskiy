import type {
  SchemeAmenity,
  SchemeAmenityCode,
  SchemeAmenityMarker,
  SchemeAmenityPlate,
  SchemeAmenityType,
  SchemeFloorPlan,
} from '#shared/types/scheme'

/**
 * Удобства на схеме `/map`: ряд чипов-фильтров под картой и точки на плане.
 *
 * Коды совпадают с `amenity_types[].code` из `GET /map`, поэтому при переходе на API
 * меняется только источник точек, а фильтр и разметка остаются как есть.
 */
export const schemeMallAmenityTypes: readonly SchemeAmenityType[] = [
  { code: 'toilet', label: 'Туалет', icon: 'local:toilet' },
  { code: 'mother-child', label: 'Комната матери и ребёнка', icon: 'local:mother-child' },
  { code: 'cloakroom', label: 'Гардероб', icon: 'local:cloakroom' },
  { code: 'atm', label: 'Банкоматы', icon: 'local:atm' },
  { code: 'entrance', label: 'Вход и выходы', icon: 'local:entrance' },
  { code: 'parking', label: 'Парковки', icon: 'local:parking' },
]

/**
 * Ряд чипов режима «Схема парковки» (макет 3525:46286): из городских удобств на
 * парковочных планах нарисованы только лифтовые шахты и зарядные места.
 */
export const schemeParkingAmenityTypes: readonly SchemeAmenityType[] = [
  { code: 'elevator', label: 'Лифты', icon: 'local:elevator' },
  { code: 'charging', label: 'Зарядные станции', icon: 'local:charging' },
]

/** Точка до появления id: вид, координаты подложки, уточняющая подпись, компактность. */
type SchemeAmenitySeed = readonly [
  code: SchemeAmenityCode,
  x: number,
  y: number,
  label?: string,
  compact?: boolean,
]

/**
 * Виды, чьи плашки нарисованы в подложке этажа: метка меняет фон плашки, как помещение
 * арендатора, а не ставит кружок поверх значка. Размер снят с SVG-планов — все плашки
 * 73.09×73.09 со скруглением 7.42, координаты точек совпадают с их центрами.
 */
const schemeAmenityPlates: Partial<Record<SchemeAmenityCode, SchemeAmenityPlate>> = {
  toilet: { size: 73.09, radius: 7.42 },
  'mother-child': { size: 73.09, radius: 7.42 },
}

/**
 * Координаты сняты с SVG-планов этажей (viewBox 3330×1494.43), поэтому лежат
 * поверх нарисованных пиктограмм:
 *
 * - `toilet` — центры плашек «WC» на плане (бейдж с людьми и стрелками вверх/вниз —
 *   это лифт, на планах ТРЦ он в данные не входит);
 * - `mother-child` — центры бейджей «мать и ребёнок»;
 * - `cloakroom` — якорь подписи «ГАРДЕРОБ»;
 * - `entrance` — якоря подписей «ВХОД В ТРЦ»;
 * - `atm` — точки перед подписями банков: легенда зоны банков на 0 и 4 этажах и
 *   «СБЕР БАНК» в коридоре у БАТИК на 2 этаже; там метки компактные, чтобы не
 *   закрывать подпись;
 * - `parking` — подписи «ВЪЕЗД»/«ВЫЕЗД» на парковочных этажах (приблизительно);
 * - `elevator` — центры бейджей «лифт» (три фигуры со стрелками) на парковочных этажах;
 * - `charging` — пиктограмма машины с кабелем у подписи «ЗАРЯДНЫЕ СТАНЦИИ»; на -3 и -4
 *   зарядных мест нет, точка остаётся только на -2.
 *
 * Это демо-данные: после заполнения `floors[].amenities` в админке они уступают место API.
 */
const amenitySeeds: Record<string, readonly SchemeAmenitySeed[]> = {
  '0': [
    ['cloakroom', 560, 506],
    // Пять банкоматов у зоны банков в левой части плана: точки стоят рядом
    // с подписями легенды, поэтому метки компактные.
    ['atm', 574, 649, 'Альфа-Банк', true],
    ['atm', 675, 648, 'ПСБ Банк', true],
    ['atm', 759, 646, 'Райффайзен Банк', true],
    ['atm', 574, 694, 'Т-Банк', true],
    ['atm', 677, 693, 'Русский Стандарт', true],
  ],
  '1': [
    ['toilet', 1045, 439],
    ['mother-child', 955, 439],
    ['entrance', 228, 879],
    ['entrance', 1483, 1272],
  ],
  '2': [
    ['toilet', 2214, 1134],
    ['mother-child', 2118, 1134],
    // Банкомат «СБЕР БАНК» в коридоре у БАТИК: точка стоит перед подписью,
    // как банкоматы у легенды банков на 0 и 4 этажах, поэтому метка компактная.
    ['atm', 762, 896, 'Сбербанк', true],
  ],
  '3': [
    ['toilet', 2189, 1132],
    ['mother-child', 2093, 1132],
  ],
  '4': [
    ['toilet', 2163, 1126],
    ['mother-child', 2073, 1126],
    // Пять банкоматов у зоны банков: точки идут колонкой по строкам легенды.
    ['atm', 2486, 739, 'Альфа-Банк', true],
    ['atm', 2486, 784, 'Т-Банк', true],
    ['atm', 2484, 818, 'Сбербанк', true],
    ['atm', 2486, 857, 'Озон Банк', true],
    ['atm', 2486, 904, 'Уралсиб', true],
  ],
  '5': [
    ['toilet', 1218, 643],
    ['mother-child', 1218, 553],
  ],
  '-2': [
    ['parking', 720, 668, 'Въезд'],
    ['parking', 2226, 1019, 'Выезд'],
    ['elevator', 625, 900],
    ['elevator', 1590, 900],
    ['elevator', 1915, 1150],
    ['charging', 1290, 1120],
  ],
  '-3': [
    ['parking', 690, 459, 'Въезд на 4 этаж'],
    ['parking', 2226, 1006, 'Выезд'],
    ['elevator', 615, 900],
    ['elevator', 1605, 900],
    ['elevator', 1960, 1155],
  ],
  '-4': [
    ['parking', 1393, 488, 'Въезд'],
    ['parking', 2226, 1011, 'Выезд'],
    ['elevator', 615, 900],
    ['elevator', 1605, 900],
    ['elevator', 1960, 1155],
  ],
}

/** Точки удобств по id этажа. */
export const schemeFloorAmenities: Record<string, SchemeAmenity[]> = Object.fromEntries(
  Object.entries(amenitySeeds).map(([floorId, seeds]) => [
    floorId,
    seeds.map(([code, x, y, label, compact]) => ({
      id: `a${floorId}-${code}-${x}-${y}`,
      code,
      x,
      y,
      ...(label ? { label } : {}),
      ...(compact ? { compact } : {}),
    })),
  ]),
)

/**
 * Чипы режима, у которых на этаже есть хотя бы одна точка: пустой фильтр не показываем —
 * на 0 этаже нет туалета, на -4 нет зарядных станций, и клик по такому чипу ничего не даёт.
 */
export function getSchemeFloorAmenityTypes(
  floor: SchemeFloorPlan | undefined,
  types: readonly SchemeAmenityType[],
): SchemeAmenityType[] {
  const present = new Set((floor?.amenities ?? []).map((amenity) => amenity.code))

  return types.filter((type) => present.has(type.code))
}

/** Маркеры выбранного вида удобства на этаже: подпись вида и иконка из справочника. */
export function getSchemeAmenityMarkers(
  floor: SchemeFloorPlan | undefined,
  types: readonly SchemeAmenityType[],
  code: SchemeAmenityCode,
): SchemeAmenityMarker[] {
  const type = types.find((item) => item.code === code)

  if (!type) {
    return []
  }

  const plate = schemeAmenityPlates[code]

  return (floor?.amenities ?? [])
    .filter((amenity) => amenity.code === code)
    .map((amenity) => ({
      ...amenity,
      label: amenity.label ?? type.label,
      icon: type.icon,
      ...(plate ? { plate } : {}),
    }))
}
