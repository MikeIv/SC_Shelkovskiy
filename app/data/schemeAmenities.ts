import type {
  SchemeAmenity,
  SchemeAmenityCode,
  SchemeAmenityMarker,
  SchemeAmenityType,
  SchemeFloorPlan,
} from '#shared/types/scheme'

/**
 * Удобства на схеме `/map`: ряд чипов-фильтров под картой и точки на плане.
 *
 * Коды совпадают с `amenity_types[].code` из `GET /map`, поэтому при переходе на API
 * меняется только источник точек, а фильтр и разметка остаются как есть.
 */
export const schemeAmenityTypes: readonly SchemeAmenityType[] = [
  { code: 'toilet', label: 'Туалет', icon: 'local:toilet' },
  { code: 'mother-child', label: 'Комната матери и ребёнка', icon: 'local:mother-child' },
  { code: 'cloakroom', label: 'Гардероб', icon: 'local:cloakroom' },
  { code: 'atm', label: 'Банкоматы', icon: 'local:atm' },
  { code: 'entrance', label: 'Вход и выходы', icon: 'local:entrance' },
  { code: 'parking', label: 'Парковки', icon: 'local:parking' },
]

/** Точка до появления id: вид, координаты подложки и уточняющая подпись. */
type SchemeAmenitySeed = readonly [code: SchemeAmenityCode, x: number, y: number, label?: string]

/**
 * Координаты сняты с SVG-планов этажей (viewBox 3330×1494.43), поэтому лежат
 * поверх нарисованных пиктограмм:
 *
 * - `toilet` — центры плашек «WC» на плане (бейдж с людьми и стрелками вверх/вниз —
 *   это лифт, в данные он не входит);
 * - `mother-child` — центры бейджей «мать и ребёнок»;
 * - `cloakroom` — якорь подписи «ГАРДЕРОБ»;
 * - `entrance` — якоря подписей «ВХОД В ТРЦ»;
 * - `atm` — центры помещений банков: цветные точки у подписей банков это легенда,
 *   а не адреса банкоматов;
 * - `parking` — подписи «ВЪЕЗД»/«ВЫЕЗД» на парковочных этажах (приблизительно).
 *
 * Это демо-данные: после заполнения `floors[].amenities` в админке они уступают место API.
 */
const amenitySeeds: Record<string, readonly SchemeAmenitySeed[]> = {
  '0': [
    ['cloakroom', 560, 506],
    ['atm', 1514, 1055, 'Сбербанк'],
    ['atm', 1974, 1013, 'Русский Стандарт'],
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
  ],
  '3': [
    ['toilet', 2189, 1132],
    ['mother-child', 2093, 1132],
  ],
  '4': [
    ['toilet', 2163, 1126],
    ['mother-child', 2073, 1126],
    ['atm', 2360, 746, 'Альфа-Банк'],
  ],
  '5': [
    ['toilet', 1218, 643],
    ['mother-child', 1218, 553],
  ],
  '-2': [
    ['parking', 720, 668, 'Въезд'],
    ['parking', 2226, 1019, 'Выезд'],
  ],
  '-3': [
    ['parking', 690, 459, 'Въезд на 4 этаж'],
    ['parking', 2226, 1006, 'Выезд'],
  ],
  '-4': [
    ['parking', 1393, 488, 'Въезд'],
    ['parking', 2226, 1011, 'Выезд'],
  ],
}

/** Точки удобств по id этажа. */
export const schemeFloorAmenities: Record<string, SchemeAmenity[]> = Object.fromEntries(
  Object.entries(amenitySeeds).map(([floorId, seeds]) => [
    floorId,
    seeds.map(([code, x, y, label]) => ({
      id: `a${floorId}-${code}-${x}-${y}`,
      code,
      x,
      y,
      ...(label ? { label } : {}),
    })),
  ]),
)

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

  return (floor?.amenities ?? [])
    .filter((amenity) => amenity.code === code)
    .map((amenity) => ({
      ...amenity,
      label: amenity.label ?? type.label,
      icon: type.icon,
    }))
}
