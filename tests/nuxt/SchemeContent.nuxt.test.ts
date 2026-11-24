import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { CatalogCardItem } from '#shared/types/catalog'
import { schemePage } from '~/data/schemePage'
import { cafesCatalogItems } from '~/data/cafesCatalogItems'
import { shopsCatalogItems } from '~/data/shopsCatalogItems'
import SchemeContent from '~/components/scheme/Content.vue'

const routeQuery = vi.hoisted(() => ({ value: {} as Record<string, string> }))
const tenantState = vi.hoisted(() => ({ items: null as Ref<CatalogCardItem[]> | null }))

/**
 * Только `query` подменяем: с Nuxt 4.7 статичный `<NuxtLink>` в client-бандле резолвится
 * через `route.matched`, и усечённый роут роняет рендер (`matched is not iterable`).
 */
mockNuxtImport('useRoute', (original) => () => ({ ...original(), query: routeQuery.value }))
mockNuxtImport('useMapTenants', () => () => {
  tenantState.items ??= ref<CatalogCardItem[]>([])
  return { items: tenantState.items }
})

const secondFloor = schemePage.mallFloors.find(
  (floor) => floor.id === schemePage.defaultMallFloorId,
)

function dialogOf(wrapper: Awaited<ReturnType<typeof mountSuspended>>): string {
  return wrapper.find('[role="dialog"]').text()
}

describe('SchemeContent', () => {
  beforeEach(() => {
    routeQuery.value = {}
    tenantState.items = ref<CatalogCardItem[]>([...shopsCatalogItems, ...cafesCatalogItems])
  })

  it('показывает помещения этажа по умолчанию', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    expect(wrapper.find('h1').text()).toBe('Схема')
    expect(wrapper.findAll('g[data-unit]')).toHaveLength(secondFloor?.units.length ?? 0)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('открывает попап по клику на помещение и закрывает по Escape', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    await wrapper.find('g[data-unit]').trigger('click')
    await nextTick()

    expect(dialogOf(wrapper)).toContain(secondFloor?.units[0]?.name ?? '')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('смена этажа сбрасывает выбранное помещение', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    await wrapper.find('g[data-unit]').trigger('click')
    await nextTick()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    const firstFloorButton = wrapper.findAll('button').find((button) => button.text() === '0')
    await firstFloorButton?.trigger('click')
    await nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.findAll('g[data-unit]')).toHaveLength(
      schemePage.mallFloors.find((floor) => floor.id === '0')?.units.length ?? 0,
    )
  })

  it('открывает арендатора по ссылке из каталога', async () => {
    routeQuery.value = { tenant: 'befree' }

    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })
    await nextTick()

    expect(dialogOf(wrapper)).toContain('BEFREE')
    expect(dialogOf(wrapper)).toContain('2 этаж')
  })

  it('подхватывает арендатора, когда каталог догрузился после первого кадра', async () => {
    routeQuery.value = { tenant: 'zarina' }
    tenantState.items = ref<CatalogCardItem[]>([])

    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })
    await nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    tenantState.items!.value = [
      {
        id: 'zarina',
        imageSrc: '/images/shops/zarina.png',
        imageAlt: 'ZARINA',
        category: 'Женская одежда',
        title: 'ZARINA',
        floor: '2 этаж',
        to: '/shops/zarina',
        tenantId: 'zarina',
      },
    ]
    await nextTick()
    await nextTick()

    expect(dialogOf(wrapper)).toContain('ZARINA')
  })

  it('неизвестный арендатор не открывает попап', async () => {
    routeQuery.value = { tenant: 'nope' }

    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })
    await nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
