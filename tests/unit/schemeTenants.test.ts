import { describe, expect, it } from 'vitest'
import type { CatalogCardItem } from '#shared/types/catalog'
import type { SchemeFloorPlan, SchemeUnit } from '#shared/types/scheme'
import {
  buildSchemeTenantIndex,
  findSchemeUnitByTenant,
  findTenantForUnit,
  getSchemeUnitInfo,
  mergeTenantCatalog,
  normalizeTenantName,
} from '../../app/data/schemeTenants'

const unit: SchemeUnit = {
  id: 'f2-3',
  name: 'ZARINA',
  path: 'M0,0h10v10h-10Z',
  bbox: { x: 0, y: 0, width: 10, height: 10 },
  status: 'open',
}

const zarina: CatalogCardItem = {
  id: 'zarina',
  imageSrc: '/images/home/brands/zarina.png',
  imageAlt: 'ZARINA',
  category: 'Женская одежда',
  title: 'ZARINA',
  floor: '2 этаж',
  to: '/shops/zarina',
  tenantId: 'zarina',
}

const zarinaFirstFloor: CatalogCardItem = { ...zarina, floor: '1 этаж', tenantId: 'zarina-1' }

function floor(id: string, units: SchemeUnit[]): SchemeFloorPlan {
  return {
    id,
    label: id,
    width: 100,
    height: 100,
    backgroundSrc: `/images/scheme/floor-${id}.svg`,
    backgroundAlt: `Схема ${id} этажа`,
    units,
  }
}

const floors: SchemeFloorPlan[] = [floor('2', [unit]), floor('1', [])]

describe('normalizeTenantName', () => {
  it('не зависит от регистра, «ё», пробелов и знаков', () => {
    expect(normalizeTenantName('585*Золотой')).toBe('585ЗОЛОТОЙ')
    expect(normalizeTenantName('АПТЕКА ДОКТОР СТОЛЕТОВ')).toBe('АПТЕКАДОКТОРСТОЛЕТОВ')
    expect(normalizeTenantName('Сыроварня')).toBe(normalizeTenantName('СЫРОВАРНЯ'))
  })
})

describe('mergeTenantCatalog', () => {
  it('склеивает одноимённых арендаторов одного этажа', () => {
    const merged = mergeTenantCatalog([[zarina, { ...zarina, id: 'zarina-dup' }]])

    expect(merged).toHaveLength(1)
  })

  it('дополняет пустые поля карточки API данными мока', () => {
    const bareApi: CatalogCardItem = {
      ...zarina,
      category: '',
      imageSrc: '',
      to: undefined,
    }

    const [merged] = mergeTenantCatalog([[bareApi], [zarina]])

    expect(merged).toMatchObject({
      category: 'Женская одежда',
      imageSrc: '/images/home/brands/zarina.png',
      to: '/shops/zarina',
    })
  })

  it('сохраняет разные этажи одного бренда', () => {
    expect(mergeTenantCatalog([[zarina], [zarinaFirstFloor]])).toHaveLength(2)
  })

  it('различает точки бренда на одном этаже по подиуму', () => {
    const store: CatalogCardItem = { ...zarina, podium: '113', tenantId: 'zarina-store' }
    const kiosk: CatalogCardItem = { ...zarina, podium: 'K1_8', tenantId: 'zarina-kiosk' }

    expect(mergeTenantCatalog([[store, kiosk]]).map((item) => item.podium)).toEqual(['113', 'K1_8'])
  })

  it('карточка без подиума дополняет первую точку бренда на этаже', () => {
    const apiCard: CatalogCardItem = {
      ...zarina,
      podium: '113',
      category: '',
      imageSrc: '',
      to: undefined,
    }

    const merged = mergeTenantCatalog([[apiCard], [zarina]])

    expect(merged).toHaveLength(1)
    expect(merged[0]).toMatchObject({
      podium: '113',
      category: 'Женская одежда',
      to: '/shops/zarina',
    })
  })
})

describe('findTenantForUnit', () => {
  it('находит арендатора по названию', () => {
    const index = buildSchemeTenantIndex([zarina])

    expect(findTenantForUnit('ZARINA', '2 этаж', index)?.to).toBe('/shops/zarina')
  })

  it('предпочитает арендатора с того же этажа', () => {
    const index = buildSchemeTenantIndex([zarinaFirstFloor, zarina])

    expect(findTenantForUnit('ZARINA', '2 этаж', index)?.tenantId).toBe('zarina')
    expect(findTenantForUnit('ZARINA', '1 этаж', index)?.tenantId).toBe('zarina-1')
  })

  it('без совпадения по этажу возвращает одноимённого арендатора', () => {
    const index = buildSchemeTenantIndex([zarinaFirstFloor])

    expect(findTenantForUnit('ZARINA', '5 этаж', index)?.tenantId).toBe('zarina-1')
  })

  it('не находит незнакомый бренд', () => {
    expect(findTenantForUnit('НЕИЗВЕСТНЫЙ', '2 этаж', buildSchemeTenantIndex([zarina]))).toBe(
      undefined,
    )
  })

  it('понимает алиасы названий со схемы', () => {
    const doctor: CatalogCardItem = { ...zarina, title: 'Доктор Столетов', floor: '0 этаж' }
    const zags: CatalogCardItem = { ...zarina, title: 'Виртуальный ЗАГС', floor: '5 этаж' }
    const index = buildSchemeTenantIndex([doctor, zags])

    expect(findTenantForUnit('АПТЕКА ДОКТОР СТОЛЕТОВ', '0 этаж', index)?.title).toBe(
      'Доктор Столетов',
    )
    expect(findTenantForUnit('ЗАГС', '5 этаж', index)?.title).toBe('Виртуальный ЗАГС')
  })

  it('подбирает точку бренда по подиуму помещения', () => {
    const store: CatalogCardItem = { ...zarina, podium: '113', tenantId: 'zarina-store' }
    const kiosk: CatalogCardItem = { ...zarina, podium: 'K1_8', tenantId: 'zarina-kiosk' }
    const index = buildSchemeTenantIndex([store, kiosk])

    expect(findTenantForUnit('ZARINA', '2 этаж', index, 'K1_8')?.tenantId).toBe('zarina-kiosk')
    expect(findTenantForUnit('ZARINA', '2 этаж', index)?.tenantId).toBe('zarina-store')
  })
})

describe('getSchemeUnitInfo', () => {
  it('отдаёт ссылку и логотип как на странице арендатора', () => {
    expect(getSchemeUnitInfo(unit, '2 этаж', buildSchemeTenantIndex([zarina]))).toMatchObject({
      name: 'ZARINA',
      floorLabel: '2 этаж',
      logoSrc: '/images/home/brands/zarina.png',
      category: 'Женская одежда',
      to: '/shops/zarina',
    })
  })

  it('без арендатора оставляет только название и этаж', () => {
    const info = getSchemeUnitInfo(unit, '2 этаж', buildSchemeTenantIndex([]))

    expect(info).toMatchObject({ name: 'ZARINA', floorLabel: '2 этаж' })
    expect(info.to).toBeUndefined()
    expect(info.logoSrc).toBeUndefined()
  })
})

describe('findSchemeUnitByTenant', () => {
  it('находит помещение по id арендатора из каталога', () => {
    expect(
      findSchemeUnitByTenant(floors, 'zarina', buildSchemeTenantIndex([zarina])),
    ).toMatchObject({ floorId: '2', unit: { id: 'f2-3' } })
  })

  it('находит помещение по slug из ссылки на страницу', () => {
    const index = buildSchemeTenantIndex([zarina])

    expect(findSchemeUnitByTenant(floors, 'zarina', index)?.unit.id).toBe('f2-3')
  })

  it('понимает id помещения на схеме', () => {
    expect(findSchemeUnitByTenant(floors, 'f2-3', buildSchemeTenantIndex([]))?.floorId).toBe('2')
  })

  it('начинает поиск с этажа арендатора', () => {
    const unitOnFirst: SchemeUnit = { ...unit, id: 'f1-9', name: 'ZARINA' }
    const twoFloors = [floor('2', [unit]), floor('1', [unitOnFirst])]
    const index = buildSchemeTenantIndex([zarinaFirstFloor])

    expect(findSchemeUnitByTenant(twoFloors, 'zarina-1', index)?.unit.id).toBe('f1-9')
  })

  it('различает одинаковые названия на этаже по подиуму', () => {
    const storeUnit: SchemeUnit = { ...unit, id: 'f1-1', podium: '113' }
    const kioskUnit: SchemeUnit = { ...unit, id: 'f1-2', podium: 'K1_8' }
    const twoFloors = [floor('2', [unit]), floor('1', [storeUnit, kioskUnit])]
    const store: CatalogCardItem = { ...zarina, floor: '1 этаж', podium: '113', tenantId: 'shop' }
    const kiosk: CatalogCardItem = {
      ...zarina,
      floor: '1 этаж',
      podium: 'K1_8',
      tenantId: 'kiosk',
    }
    const index = buildSchemeTenantIndex([store, kiosk])

    expect(findSchemeUnitByTenant(twoFloors, 'kiosk', index)?.unit.id).toBe('f1-2')
    expect(findSchemeUnitByTenant(twoFloors, 'shop', index)?.unit.id).toBe('f1-1')
  })

  it('находит помещение по алиасу названия', () => {
    const karaokeUnit: SchemeUnit = { ...unit, id: 'f5-1', name: 'КАРАОКЕ БУДКА' }
    const karaoke: CatalogCardItem = {
      ...zarina,
      id: 'karaoke',
      title: 'Караоке',
      floor: '5 этаж',
      to: '/entertainment/karaoke',
      tenantId: 'karaoke',
    }
    const index = buildSchemeTenantIndex([karaoke])

    expect(findSchemeUnitByTenant([floor('5', [karaokeUnit])], 'karaoke', index)?.unit.id).toBe(
      'f5-1',
    )
  })

  it('возвращает undefined для неизвестного арендатора', () => {
    expect(findSchemeUnitByTenant(floors, 'nope', buildSchemeTenantIndex([zarina]))).toBeUndefined()
  })
})

/**
 * Подписи зон паркинга набраны на схеме капсом и с «&»/дефисом — карточка
 * каталога должна находиться по ним несмотря на расхождение написания.
 */
describe('попап арендаторов паркинга', () => {
  const parkingCards: CatalogCardItem[] = [
    {
      ...zarina,
      id: '82',
      title: '13 Detailing & Car Wash',
      floor: '-2 этаж',
      podium: '201p',
      to: '/services/black-star-detailing-car-wash',
      tenantId: 'black-star-detailing-car-wash',
    },
    {
      ...zarina,
      id: '418',
      title: 'Центр-дооснащения',
      floor: '-3 этаж',
      podium: '303p',
      to: '/services/centr-doosnashcheniya',
      tenantId: 'centr-doosnashcheniya',
    },
    {
      ...zarina,
      id: '251',
      title: 'Изготовление регистрационных знаков для а/м',
      floor: '-3 этаж',
      podium: '302p',
      to: '/services/izgotovlenie-registracionnyh-znakov-dlya-a-m',
      tenantId: 'izgotovlenie-registracionnyh-znakov-dlya-a-m',
    },
  ]
  const index = buildSchemeTenantIndex(parkingCards)

  it.each([
    ['13 DETAILING & CAR WASH', '-2 этаж', '/services/black-star-detailing-car-wash'],
    ['ЦЕНТР ДООСНАЩЕНИЯ', '-3 этаж', '/services/centr-doosnashcheniya'],
    [
      'ИЗГОТОВЛЕНИЕ РЕГИСТРАЦИОННЫХ ЗНАКОВ ДЛЯ А/М',
      '-3 этаж',
      '/services/izgotovlenie-registracionnyh-znakov-dlya-a-m',
    ],
  ])('%s → %s', (name, floorLabel, to) => {
    const info = getSchemeUnitInfo({ ...unit, id: 'f-2-1', name }, floorLabel, index)

    expect(info).toMatchObject({ name, floorLabel, status: 'open', to })
  })

  /** Ссылка `/map?tenant=…` ищет помещение и по id, и по slug каталога. */
  it.each([['f-2-1'], ['black-star-detailing-car-wash']])(
    'ссылка ?tenant=%s открывает зону на паркинге',
    (tenantId) => {
      const parkingFloor = floor('-2', [{ ...unit, id: 'f-2-1', name: '13 DETAILING & CAR WASH' }])

      expect(findSchemeUnitByTenant([parkingFloor], tenantId, index)).toMatchObject({
        floorId: '-2',
        unit: { id: 'f-2-1', name: '13 DETAILING & CAR WASH' },
      })
    },
  )
})
