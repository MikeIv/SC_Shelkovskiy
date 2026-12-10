/**
 * Связь помещений на схеме с арендаторами каталога.
 *
 * Данные приходят из `/api/tenants?type=…` (логотип, категория, адрес страницы),
 * поэтому попап схемы знает о бренде то же, что и страница арендатора.
 * Каталог схлопывается в индекс один раз: по клику ищем по названию без перебора списка.
 */
import type { CatalogCardItem } from '#shared/types/catalog'
import type { SchemeFloorPlan, SchemeUnit, SchemeUnitInfo } from '#shared/types/scheme'

/** Сравнение названий: регистр, «ё», пробелы, кавычки и знаки не важны. */
export function normalizeTenantName(value: string): string {
  return value
    .toUpperCase()
    .replace(/Ё/g, 'Е')
    .replace(/[^0-9A-ZА-Я]+/g, '')
}

/** Название на схеме → название в каталоге, когда они расходятся. */
const aliases: Record<string, string> = {
  АПТЕКАДОКТОРСТОЛЕТОВ: 'ДОКТОРСТОЛЕТОВ',
  МАССАЖНЫЕКРЕСЛАYAMAGUCHI: 'YAMAGUCHI',
  ЗАГС: 'ВИРТУАЛЬНЫЙЗАГС',
  КАРАОКЕБУДКА: 'КАРАОКЕ',
  BRIGHT: 'BRIGHTISRAELIGRIL',
}

/** Арендаторы для поиска: название → карточки, slug/id/путь → карточка. */
export interface SchemeTenantIndex {
  byName: Map<string, CatalogCardItem[]>
  bySlug: Map<string, CatalogCardItem>
}

/**
 * Порядок разделов задаёт приоритет: карточка API идёт первой, мок дополняет
 * пустые поля, если в админке не завели категорию или адрес страницы.
 * Подиум различает точки бренда на одном этаже — это разные помещения.
 */
export function mergeTenantCatalog(
  sections: ReadonlyArray<readonly CatalogCardItem[]>,
): CatalogCardItem[] {
  const byKey = new Map<string, CatalogCardItem>()
  /** Первая карточка бренда на этаже: карточки без подиума (моки) её дополняют. */
  const firstBrandKey = new Map<string, string>()

  for (const section of sections) {
    for (const item of section) {
      const name = normalizeTenantName(item.title)

      if (!name) {
        continue
      }

      const brand = `${name}|${item.floor}`
      const key = item.podium ? `${brand}|${item.podium}` : (firstBrandKey.get(brand) ?? brand)

      if (!firstBrandKey.has(brand)) {
        firstBrandKey.set(brand, key)
      }

      const existing = byKey.get(key)

      byKey.set(key, existing ? mergeCardFields(existing, item) : item)
    }
  }

  return [...byKey.values()]
}

function mergeCardFields(target: CatalogCardItem, source: CatalogCardItem): CatalogCardItem {
  return {
    ...target,
    category: target.category || source.category,
    imageSrc: target.imageSrc || source.imageSrc,
    imageAlt: target.imageAlt || source.imageAlt,
    to: target.to || source.to,
    mapUrl: target.mapUrl || source.mapUrl,
    tenantId: target.tenantId || source.tenantId,
  }
}

function slugsOf(item: CatalogCardItem): string[] {
  const fromPath = item.to?.split('/').filter(Boolean).pop()

  return [item.tenantId, item.id, fromPath].filter((value): value is string => Boolean(value))
}

export function buildSchemeTenantIndex(items: readonly CatalogCardItem[]): SchemeTenantIndex {
  const byName = new Map<string, CatalogCardItem[]>()
  const bySlug = new Map<string, CatalogCardItem>()

  for (const item of items) {
    const name = normalizeTenantName(item.title)

    if (name) {
      const sameName = byName.get(name)

      if (sameName) {
        sameName.push(item)
      } else {
        byName.set(name, [item])
      }
    }

    for (const slug of slugsOf(item)) {
      if (!bySlug.has(slug)) {
        bySlug.set(slug, item)
      }
    }
  }

  return { byName, bySlug }
}

/**
 * Арендатор для подписи помещения.
 * Одноимённые бренды бывают на разных этажах и на одном этаже в разных точках —
 * сначала ищем совпадение по этажу и подиуму.
 */
export function findTenantForUnit(
  name: string,
  floorLabel: string,
  index: SchemeTenantIndex,
  podium?: string,
): CatalogCardItem | undefined {
  const normalized = normalizeTenantName(name)
  const matches = index.byName.get(aliases[normalized] ?? normalized)

  if (!matches?.length) {
    return undefined
  }

  const onFloor = matches.filter((item) => item.floor === floorLabel)

  if (!onFloor.length) {
    return matches[0]
  }

  const byPodium = podium ? onFloor.find((item) => item.podium === podium) : undefined

  return byPodium ?? onFloor[0]
}

/** Данные попапа для помещения. */
export function getSchemeUnitInfo(
  unit: SchemeUnit,
  floorLabel: string,
  index: SchemeTenantIndex,
): SchemeUnitInfo {
  const tenant = findTenantForUnit(unit.name, floorLabel, index, unit.podium)

  return {
    id: unit.id,
    name: unit.name,
    floorLabel,
    status: unit.status,
    logoSrc: tenant?.imageSrc,
    logoAlt: tenant?.imageAlt,
    category: tenant?.category,
    to: tenant?.to,
  }
}

function floorLabelOf(floor: SchemeFloorPlan): string {
  return `${floor.label} этаж`
}

/** Подпись на схеме → название арендатора с учётом алиасов. */
function unitMatchesTenant(unitName: string, tenantTitle: string): boolean {
  const normalized = normalizeTenantName(unitName)

  return (aliases[normalized] ?? normalized) === normalizeTenantName(tenantTitle)
}

/** Этаж и помещение по id арендатора — для `?tenant=` из каталога. */
export function findSchemeUnitByTenant(
  floors: readonly SchemeFloorPlan[],
  tenantId: string,
  index: SchemeTenantIndex,
): { floorId: string; unit: SchemeUnit } | undefined {
  for (const floor of floors) {
    const byId = floor.units.find((unit) => unit.id === tenantId)

    if (byId) {
      return { floorId: floor.id, unit: byId }
    }
  }

  const tenant = index.bySlug.get(tenantId)

  if (!tenant) {
    return undefined
  }

  /** Бренды с несколькими магазинами: начинаем с этажа из каталога. */
  const tenantFloor = floors.find((floor) => floorLabelOf(floor) === tenant.floor)
  const ordered = tenantFloor
    ? [tenantFloor, ...floors.filter((floor) => floor !== tenantFloor)]
    : floors

  /** Одноимённые помещения одного этажа различает номер подиума из каталога. */
  const podium = tenant.podium?.trim()

  if (podium && tenantFloor) {
    const podiumUnit = tenantFloor.units.find((candidate) => candidate.podium === podium)

    if (podiumUnit) {
      return { floorId: tenantFloor.id, unit: podiumUnit }
    }
  }

  for (const floor of ordered) {
    const unit = floor.units.find((candidate) => unitMatchesTenant(candidate.name, tenant.title))

    if (unit) {
      return { floorId: floor.id, unit }
    }
  }

  return undefined
}
