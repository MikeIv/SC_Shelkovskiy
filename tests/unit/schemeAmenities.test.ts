import { describe, expect, it } from 'vitest'
import type { SchemeAmenityCode } from '../../shared/types/scheme'
import {
  getSchemeAmenityMarkers,
  schemeAmenityTypes,
  schemeFloorAmenities,
} from '../../app/data/schemeAmenities'
import { schemePage } from '../../app/data/schemePage'

const PLAN_WIDTH = 3330
const PLAN_HEIGHT = 1494.43
const CODES: SchemeAmenityCode[] = [
  'toilet',
  'mother-child',
  'cloakroom',
  'atm',
  'entrance',
  'parking',
]

describe('schemeAmenityTypes', () => {
  it('повторяет ряд чипов из макета', () => {
    expect(schemeAmenityTypes.map((type) => type.code)).toEqual(CODES)
    expect(schemeAmenityTypes.map((type) => type.label)).toEqual([
      'Туалет',
      'Комната матери и ребёнка',
      'Гардероб',
      'Банкоматы',
      'Вход и выходы',
      'Парковки',
    ])
  })

  it('каждому виду задана иконка проекта', () => {
    for (const type of schemeAmenityTypes) {
      expect(type.icon.startsWith('local:')).toBe(true)
    }
  })
})

describe('schemeFloorAmenities', () => {
  it('точки не выходят за подложку и различаются по id', () => {
    for (const [floorId, amenities] of Object.entries(schemeFloorAmenities)) {
      const ids = new Set<string>()

      for (const amenity of amenities) {
        expect(CODES, floorId).toContain(amenity.code)
        expect(ids.has(amenity.id), amenity.id).toBe(false)
        ids.add(amenity.id)

        expect(amenity.x).toBeGreaterThan(0)
        expect(amenity.x).toBeLessThan(PLAN_WIDTH)
        expect(amenity.y).toBeGreaterThan(0)
        expect(amenity.y).toBeLessThan(PLAN_HEIGHT)
      }
    }
  })

  it('этажи схемы получают свои точки, остальные — пусто', () => {
    const floor = schemePage.mallFloors.find((item) => item.id === '2')

    expect(floor?.amenities).toEqual(schemeFloorAmenities['2'])
    expect(schemePage.mallFloors.find((item) => item.id === '6')?.amenities).toEqual([])
    expect(schemeFloorAmenities['7']).toBeUndefined()
  })

  it('у каждого вида есть хотя бы одна точка на схеме', () => {
    const used = new Set(
      Object.values(schemeFloorAmenities)
        .flat()
        .map((amenity) => amenity.code),
    )

    expect([...used].sort()).toEqual([...CODES].sort())
  })

  it('туалеты стоят только на этажах с плашкой «WC»', () => {
    const floorsWithToilet = Object.entries(schemeFloorAmenities)
      .filter(([, amenities]) => amenities.some((amenity) => amenity.code === 'toilet'))
      .map(([floorId]) => floorId)
      .sort()

    expect(floorsWithToilet).toEqual(['1', '2', '3', '4', '5'])
  })
})

describe('getSchemeAmenityMarkers', () => {
  const floor = schemePage.mallFloors.find((item) => item.id === '2')

  it('оставляет маркеры выбранного вида и подписывает их', () => {
    const banksFloor = schemePage.mallFloors.find((item) => item.id === '0')
    const markers = getSchemeAmenityMarkers(banksFloor, schemeAmenityTypes, 'atm')

    expect(markers).toHaveLength(5)
    expect(markers.every((marker) => marker.compact)).toBe(true)
    expect(markers[0]).toMatchObject({
      code: 'atm',
      label: 'Альфа-Банк',
      icon: 'local:atm',
      x: 574,
      y: 649,
    })
  })

  it('без уточнения точки подписывает маркер названием вида', () => {
    const markers = getSchemeAmenityMarkers(floor, schemeAmenityTypes, 'toilet')

    expect(markers).toHaveLength(1)
    expect(markers[0]?.label).toBe('Туалет')
    expect(markers[0]).toMatchObject({ x: 2214, y: 1134 })
  })

  it('на этаже без выбранного вида отдаёт пустой список', () => {
    expect(getSchemeAmenityMarkers(floor, schemeAmenityTypes, 'cloakroom')).toEqual([])
    expect(getSchemeAmenityMarkers(undefined, schemeAmenityTypes, 'toilet')).toEqual([])
  })

  it('неизвестный вид не даёт маркеров', () => {
    expect(getSchemeAmenityMarkers(floor, schemeAmenityTypes, 'lift' as SchemeAmenityCode)).toEqual(
      [],
    )
  })
})
