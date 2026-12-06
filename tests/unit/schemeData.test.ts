import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { schemeFloorUnits } from '../../app/data/schemeUnits'
import { schemePage } from '../../app/data/schemePage'

const PLAN_WIDTH = 3330
const PLAN_HEIGHT = 1494.43
const UNIT_ID = /^f(-?\d+)-(\d+)$/

/** Зоны паркинга: помещения заданы вручную, машиноместа не кликабельны. */
const PARKING_ZONES = [
  '-2:13 DETAILING & CAR WASH',
  '-3:ЦЕНТР ДООСНАЩЕНИЯ',
  '-3:ИЗГОТОВЛЕНИЕ РЕГИСТРАЦИОННЫХ ЗНАКОВ ДЛЯ А/М',
]

describe('schemeFloorUnits', () => {
  it('содержит помещения этажей 0–6 и кураторские зоны паркинга', () => {
    expect(Object.keys(schemeFloorUnits).sort()).toEqual([
      '-2',
      '-3',
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ])

    for (const [floorId, units] of Object.entries(schemeFloorUnits)) {
      /** 6 этаж занят одним арендатором, зоны паркинга заданы вручную. */
      const minUnits = floorId === '6' || floorId.startsWith('-') ? 1 : 20

      expect(units.length, floorId).toBeGreaterThanOrEqual(minUnits)
    }
  })

  it('у каждого помещения корректный id, название и контур', () => {
    for (const [floorId, units] of Object.entries(schemeFloorUnits)) {
      const ids = new Set<string>()

      for (const unit of units) {
        const match = UNIT_ID.exec(unit.id)

        expect(match?.[1]).toBe(floorId)
        expect(ids.has(unit.id)).toBe(false)
        ids.add(unit.id)

        expect(unit.name.trim().length).toBeGreaterThan(0)
        expect(unit.path.startsWith('M')).toBe(true)
        expect(unit.path).toMatch(/z$/i)

        expect(unit.bbox.width).toBeGreaterThan(0)
        expect(unit.bbox.height).toBeGreaterThan(0)
        expect(unit.bbox.x).toBeGreaterThanOrEqual(0)
        expect(unit.bbox.y).toBeGreaterThanOrEqual(0)
        expect(unit.bbox.x + unit.bbox.width).toBeLessThanOrEqual(PLAN_WIDTH)
        expect(unit.bbox.y + unit.bbox.height).toBeLessThanOrEqual(PLAN_HEIGHT)
      }
    }
  })

  it('помещения «скоро открытие» размечены статусом', () => {
    for (const units of Object.values(schemeFloorUnits)) {
      for (const unit of units) {
        expect(['open', 'coming-soon']).toContain(unit.status)
        if (unit.status === 'coming-soon') {
          expect(unit.name).toBe('Скоро открытие')
        }
      }
    }
  })

  it('номера подиумов уникальны в пределах этажа', () => {
    for (const [floorId, units] of Object.entries(schemeFloorUnits)) {
      const podiums = units
        .map((unit) => unit.podium?.trim())
        .filter((podium): podium is string => Boolean(podium))

      expect(new Set(podiums).size, `${floorId} этаж`).toBe(podiums.length)
    }
  })
})

describe('schemePage', () => {
  it('этажи ТРЦ идут от 6 к 0 и берут помещения из сгенерированных данных', () => {
    expect(schemePage.mallFloors.map((floor) => floor.id)).toEqual([
      '6',
      '5',
      '4',
      '3',
      '2',
      '1',
      '0',
    ])

    for (const floor of schemePage.mallFloors) {
      expect(floor.backgroundSrc).toBe(`/images/scheme/floor-${floor.id}.svg`)
      expect(floor.units).toEqual(schemeFloorUnits[floor.id] ?? [])
      expect(floor.width).toBe(PLAN_WIDTH)
      expect(floor.height).toBe(PLAN_HEIGHT)
    }
  })

  it('6 этаж занят одним арендатором, на паркинге кликабельны только зоны услуг', () => {
    const floor6 = schemePage.mallFloors.find((floor) => floor.id === '6')

    expect(floor6?.units.map((unit) => unit.name)).toEqual(['WORLD CLASS'])
    expect(floor6?.units[0]?.status).toBe('open')
    expect(schemePage.parkingFloors.map((floor) => floor.id)).toEqual(['-2', '-3', '-4'])

    const zones = schemePage.parkingFloors.flatMap((floor) =>
      floor.units.map((unit) => `${floor.id}:${unit.name}`),
    )

    expect(zones.sort()).toEqual([...PARKING_ZONES].sort())
    expect(schemePage.parkingFloors.find((floor) => floor.id === '-4')?.units).toEqual([])
  })

  it('этажи по умолчанию существуют', () => {
    expect(schemePage.mallFloors.some((floor) => floor.id === schemePage.defaultMallFloorId)).toBe(
      true,
    )
    expect(
      schemePage.parkingFloors.some((floor) => floor.id === schemePage.defaultParkingFloorId),
    ).toBe(true)
  })

  it('все подложки схем лежат в public', () => {
    const floors = [...schemePage.mallFloors, ...schemePage.parkingFloors]

    for (const floor of floors) {
      const file = join(process.cwd(), 'public', floor.backgroundSrc)

      expect(existsSync(file)).toBe(true)
      expect(readFileSync(file, 'utf8').startsWith('<')).toBe(true)
    }
  })
})
