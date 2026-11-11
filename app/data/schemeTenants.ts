import type { CatalogCardItem } from '#shared/types/catalog'
import type { TenantCatalog } from '#shared/types/tenantDetail'
import type { SchemeFloorPlan, SchemeUnit, SchemeUnitInfo } from '#shared/types/scheme'
import { cafesCatalogItems } from './cafesCatalogItems'
import { entertainmentCatalogItems } from './entertainmentCatalogItems'
import { servicesCatalogItems } from './servicesCatalogItems'
import { shopsCatalogItems } from './shopsCatalogItems'

/** Арендатор каталога, найденный по названию помещения. */
export type SchemeTenant = {
  catalog: TenantCatalog
  item: CatalogCardItem
}

/**
 * Каталоги, по которым ищется арендатор для попапа схемы.
 * Порядок важен: при совпадении названий выигрывает первый каталог.
 */
const catalogs: Array<[TenantCatalog, readonly CatalogCardItem[]]> = [
  ['shops', shopsCatalogItems],
  ['cafes', cafesCatalogItems],
  ['services', servicesCatalogItems],
  ['entertainment', entertainmentCatalogItems],
]

/** Ручные соответствия: в схеме название отличается от карточки каталога. */
const aliases: Record<string, string> = {
  АПТЕКАДОКТОРСТОЛЕТОВ: 'doktor-stoletov',
}

/** Сравнение названий: регистр, «ё», пробелы, кавычки и знаки не важны. */
function normalizeName(value: string): string {
  return value
    .toUpperCase()
    .replace(/Ё/g, 'Е')
    .replace(/[^0-9A-ZА-Я]+/g, '')
}

type TenantIndex = {
  byName: Map<string, SchemeTenant>
  byTenantId: Map<string, SchemeTenant>
}

let tenantIndex: TenantIndex | null = null

function buildIndex(): TenantIndex {
  if (tenantIndex) {
    return tenantIndex
  }

  const byName = new Map<string, SchemeTenant>()
  const byTenantId = new Map<string, SchemeTenant>()

  for (const [catalog, items] of catalogs) {
    for (const item of items) {
      // Копии карточек с суффиксом `-dup-N` нужны каталогу, не схеме.
      if (item.id.includes('-dup-')) {
        continue
      }

      const tenant: SchemeTenant = { catalog, item }
      const name = normalizeName(item.title)
      if (name && !byName.has(name)) {
        byName.set(name, tenant)
      }
      if (item.tenantId && !byTenantId.has(item.tenantId)) {
        byTenantId.set(item.tenantId, tenant)
      }
    }
  }

  tenantIndex = { byName, byTenantId }
  return tenantIndex
}

/** Арендатор каталога для названия помещения на схеме; нет — только имя и этаж. */
export function getSchemeTenant(name: string): SchemeTenant | undefined {
  const { byName, byTenantId } = buildIndex()
  const normalized = normalizeName(name)
  const aliasId = aliases[normalized]

  if (aliasId) {
    return byTenantId.get(aliasId)
  }

  return byName.get(normalized)
}

/** Данные попапа для помещения. */
export function getSchemeUnitInfo(unit: SchemeUnit, floorLabel: string): SchemeUnitInfo {
  const tenant = getSchemeTenant(unit.name)

  return {
    id: unit.id,
    name: unit.name,
    floorLabel,
    status: unit.status,
    category: tenant?.item.category,
    logoSrc: tenant?.item.imageSrc,
    logoAlt: tenant?.item.imageAlt,
    to: tenant?.item.to,
  }
}

/** Этаж и помещение по id арендатора — для `?tenant=` из каталога. */
export function findSchemeUnitByTenant(
  floors: readonly SchemeFloorPlan[],
  tenantId: string,
): { floorId: string; unit: SchemeUnit } | undefined {
  for (const floor of floors) {
    const byId = floor.units.find((unit) => unit.id === tenantId)
    if (byId) {
      return { floorId: floor.id, unit: byId }
    }

    const byTenant = floor.units.find(
      (unit) => getSchemeTenant(unit.name)?.item.tenantId === tenantId,
    )
    if (byTenant) {
      return { floorId: floor.id, unit: byTenant }
    }
  }

  return undefined
}
