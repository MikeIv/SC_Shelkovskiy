import type { SchemeFloorPlan, SchemePageContent, SchemeUnit } from '#shared/types/scheme'
import {
  schemeFloorAmenities,
  schemeMallAmenityTypes,
  schemeParkingAmenityTypes,
} from './schemeAmenities'
import { schemeFloorUnits } from './schemeUnits'

/** Координатное пространство схем этажей — как в SVG-экспорте из Figma. */
const PLAN_WIDTH = 3330
const PLAN_HEIGHT = 1494.43

const floorAlt = (label: string): string => `Схема ${label} этажа ТРЦ «Щёлковский»`

/** Подложка парковки по id этажа. */
const parkingBackgrounds: Record<string, string> = {
  '-2': '/images/scheme/parking-b2.svg',
  '-3': '/images/scheme/parking-b3.svg',
  '-4': '/images/scheme/parking-b4.svg',
}

function mallFloor(id: string): SchemeFloorPlan {
  return {
    id,
    label: id,
    width: PLAN_WIDTH,
    height: PLAN_HEIGHT,
    backgroundSrc: `/images/scheme/floor-${id}.svg`,
    backgroundAlt: floorAlt(id),
    units: schemeFloorUnits[id] ?? [],
    amenities: schemeFloorAmenities[id] ?? [],
  }
}

/**
 * Этаж паркинга: помещения кураторские — зоны услуг поверх машиномест.
 * Машиноместа кликабельными не бывают, поэтому их в данных нет.
 */
function parkingFloor(id: string, label: string): SchemeFloorPlan {
  return {
    id,
    label,
    width: PLAN_WIDTH,
    height: PLAN_HEIGHT,
    backgroundSrc: parkingBackgrounds[id] ?? '',
    backgroundAlt: `Схема парковки, этаж ${label}`,
    units: schemeFloorUnits[id] ?? [],
    amenities: schemeFloorAmenities[id] ?? [],
  }
}

/**
 * Временные данные схемы до контракта API.
 * Помещения генерируются из SVG: `scripts/scheme/build-units.mjs`.
 */
export const schemePage: SchemePageContent = {
  title: 'Схема',
  searchPlaceholder: 'Найти магазин',
  modes: [
    { id: 'mall', label: 'Схема ТРЦ' },
    { id: 'parking', label: 'Схема парковки' },
  ],
  amenityTypes: {
    mall: [...schemeMallAmenityTypes],
    parking: [...schemeParkingAmenityTypes],
  },
  mallFloors: ['6', '5', '4', '3', '2', '1', '0'].map(mallFloor),
  parkingFloors: [parkingFloor('-2', '-2'), parkingFloor('-3', '-3'), parkingFloor('-4', '-4')],
  defaultMallFloorId: '2',
  defaultParkingFloorId: '-4',
}

/** Плоский список арендаторов для поиска (все этажи ТРЦ). */
export function flattenSchemeUnits(
  floors: SchemeFloorPlan[],
): Array<{ floorId: string; unit: SchemeUnit }> {
  return floors.flatMap((floor) =>
    floor.units.map((unitItem) => ({ floorId: floor.id, unit: unitItem })),
  )
}
