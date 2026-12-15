import { describe, expect, it } from 'vitest'
import type { SchemeAmenityCode } from '../../shared/types/scheme'
import {
  getSchemeAmenityMarkers,
  getSchemeFloorAmenityTypes,
  schemeMallAmenityTypes,
  schemeParkingAmenityTypes,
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
  'elevator',
  'charging',
]

describe('ряды чипов по режимам', () => {
  it('режим ТРЦ повторяет ряд чипов из макета', () => {
    expect(schemeMallAmenityTypes.map((type) => type.code)).toEqual([
      'toilet',
      'mother-child',
      'cloakroom',
      'atm',
      'entrance',
      'parking',
    ])
    expect(schemeMallAmenityTypes.map((type) => type.label)).toEqual([
      'Туалет',
      'Комната матери и ребёнка',
      'Гардероб',
      'Банкоматы',
      'Вход и выходы',
      'Парковки',
    ])
  })

  it('режим парковки держит два чипа макета: лифты и зарядные станции', () => {
    expect(schemeParkingAmenityTypes.map((type) => type.code)).toEqual(['elevator', 'charging'])
    expect(schemeParkingAmenityTypes.map((type) => type.label)).toEqual([
      'Лифты',
      'Зарядные станции',
    ])
  })

  it('страница раздаёт ряды по режимам', () => {
    expect(schemePage.amenityTypes.mall).toEqual(schemeMallAmenityTypes)
    expect(schemePage.amenityTypes.parking).toEqual(schemeParkingAmenityTypes)
  })

  it('каждому виду задана иконка проекта', () => {
    for (const type of [...schemeMallAmenityTypes, ...schemeParkingAmenityTypes]) {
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

  it('лифты есть на всех парковочных этажах, зарядка — только на -2', () => {
    const floors = (code: SchemeAmenityCode) =>
      Object.entries(schemeFloorAmenities)
        .filter(([, amenities]) => amenities.some((amenity) => amenity.code === code))
        .map(([floorId]) => floorId)
        .sort()

    expect(floors('elevator')).toEqual(['-2', '-3', '-4'])
    expect(floors('charging')).toEqual(['-2'])
    expect(
      schemeFloorAmenities['-2']?.filter((amenity) => amenity.code === 'elevator'),
    ).toHaveLength(3)
  })
})

describe('getSchemeFloorAmenityTypes', () => {
  it('оставляет чипы только для видов, которые есть на этаже', () => {
    const secondFloor = schemePage.mallFloors.find((item) => item.id === '2')
    const types = getSchemeFloorAmenityTypes(secondFloor, schemeMallAmenityTypes)

    expect(types.map((type) => type.code)).toEqual(['toilet', 'mother-child', 'atm'])
  })

  it('сохраняет порядок ряда режима', () => {
    const banksFloor = schemePage.mallFloors.find((item) => item.id === '0')
    const types = getSchemeFloorAmenityTypes(banksFloor, schemeMallAmenityTypes)

    expect(types.map((type) => type.code)).toEqual(['cloakroom', 'atm'])
    expect(types.map((type) => type.label)).toEqual(['Гардероб', 'Банкоматы'])
  })

  it('пустой этаж и этаж без точек вида дают пустой ряд', () => {
    const sixthFloor = schemePage.mallFloors.find((item) => item.id === '6')
    const b4 = schemePage.parkingFloors.find((item) => item.id === '-4')

    expect(getSchemeFloorAmenityTypes(sixthFloor, schemeMallAmenityTypes)).toEqual([])
    expect(
      getSchemeFloorAmenityTypes(b4, schemeParkingAmenityTypes).map((type) => type.code),
    ).toEqual(['elevator'])
    expect(getSchemeFloorAmenityTypes(undefined, schemeMallAmenityTypes)).toEqual([])
  })
})

describe('getSchemeAmenityMarkers', () => {
  const floor = schemePage.mallFloors.find((item) => item.id === '2')

  it('оставляет маркеры выбранного вида и подписывает их', () => {
    const banksFloor = schemePage.mallFloors.find((item) => item.id === '0')
    const markers = getSchemeAmenityMarkers(banksFloor, schemeMallAmenityTypes, 'atm')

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
    const markers = getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'toilet')

    expect(markers).toHaveLength(1)
    expect(markers[0]?.label).toBe('Туалет')
    expect(markers[0]).toMatchObject({ x: 2214, y: 1134 })
  })

  it('плашку в подложке имеют только туалет и комната матери и ребёнка', () => {
    const plate = { size: 73.09, radius: 7.42 }

    expect(getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'toilet')[0]?.plate).toEqual(
      plate,
    )
    expect(
      getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'mother-child')[0]?.plate,
    ).toEqual(plate)
    expect(getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'atm')[0]?.plate).toBeUndefined()
  })

  it('на 2 этаже банкомат стоит у БАТИК', () => {
    const markers = getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'atm')

    expect(markers).toMatchObject([
      { code: 'atm', label: 'Сбербанк', x: 762, y: 896, compact: true },
    ])
  })

  it('на этаже без выбранного вида отдаёт пустой список', () => {
    expect(getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'cloakroom')).toEqual([])
    expect(getSchemeAmenityMarkers(undefined, schemeMallAmenityTypes, 'toilet')).toEqual([])
  })

  it('неизвестный вид не даёт маркеров', () => {
    expect(
      getSchemeAmenityMarkers(floor, schemeMallAmenityTypes, 'lift' as SchemeAmenityCode),
    ).toEqual([])
  })

  it('на паркинге рисует лифты и подписывает их названием вида', () => {
    const parkingFloor = schemePage.parkingFloors.find((item) => item.id === '-2')

    expect(getSchemeAmenityMarkers(parkingFloor, schemeMallAmenityTypes, 'elevator')).toEqual([])

    const markers = getSchemeAmenityMarkers(parkingFloor, schemeParkingAmenityTypes, 'elevator')

    expect(markers).toHaveLength(3)
    expect(markers.every((marker) => marker.label === 'Лифты')).toBe(true)
    expect(markers.every((marker) => marker.icon === 'local:elevator')).toBe(true)
    expect(markers[0]).toMatchObject({ x: 625, y: 900 })
  })

  it('зарядная точка одна и только на -2', () => {
    const b2 = schemePage.parkingFloors.find((item) => item.id === '-2')
    const b3 = schemePage.parkingFloors.find((item) => item.id === '-3')

    expect(getSchemeAmenityMarkers(b2, schemeParkingAmenityTypes, 'charging')).toMatchObject([
      { x: 1290, y: 1120, label: 'Зарядные станции' },
    ])
    expect(getSchemeAmenityMarkers(b3, schemeParkingAmenityTypes, 'charging')).toEqual([])
  })
})
