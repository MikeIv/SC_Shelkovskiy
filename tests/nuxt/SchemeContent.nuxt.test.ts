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

  it('со вкладки парковки поиск находит арендатора ТРЦ и открывает его этаж', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const parkingTab = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Схема парковки')
    await parkingTab?.trigger('click')
    await nextTick()

    const input = wrapper.find('input[type="search"]')
    await input.setValue('BEFREE')
    // happy-dom отдаёт `@input` раньше v-model: подсказки открываем повторно.
    await input.trigger('focus')
    await nextTick()

    const option = wrapper.findAll('li[role="option"]').find((item) => item.text() === 'BEFREE')
    await option?.trigger('click')
    await nextTick()
    await nextTick()

    expect(dialogOf(wrapper)).toContain('BEFREE')
    expect(dialogOf(wrapper)).toContain('2 этаж')

    const mallFloors = wrapper.get('[aria-label="Этажи ТРЦ"]')
    expect(mallFloors.find('button[aria-pressed="true"]').text()).toBe('2')
  })

  it('поиск находит зону услуг парковки и переключает режим', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const input = wrapper.find('input[type="search"]')
    await input.setValue('13 DETAILING')
    // happy-dom отдаёт `@input` раньше v-model: подсказки открываем повторно.
    await input.trigger('focus')
    await nextTick()

    const option = wrapper
      .findAll('li[role="option"]')
      .find((item) => item.text() === '13 DETAILING & CAR WASH')
    await option?.trigger('click')
    await nextTick()
    await nextTick()

    expect(dialogOf(wrapper)).toContain('13 DETAILING & CAR WASH')
    expect(dialogOf(wrapper)).toContain('-2 этаж')

    const parkingFloors = wrapper.get('[aria-label="Этажи парковки"]')
    expect(parkingFloors.find('button[aria-pressed="true"]').text()).toBe('-2')
  })

  it('показывает только чипы удобств, которые есть на этаже', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const chips = wrapper.findAll('[aria-label="Удобства на схеме"] button')

    // На 2 этаже есть только туалет, комната матери и ребёнка и банкомат у БАТИК.
    expect(chips.map((chip) => chip.text().trim())).toEqual([
      'Туалет',
      'Комната матери и ребёнка',
      'Банкоматы',
    ])
  })

  it('по умолчанию не подсвечивает ни один чип и не рисует точки', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const chips = wrapper.findAll('[aria-label="Удобства на схеме"] button')

    expect(chips).not.toHaveLength(0)
    expect(chips.some((chip) => chip.attributes('aria-pressed') === 'true')).toBe(false)
    expect(wrapper.findAll('[data-amenity]')).toHaveLength(0)
  })

  it('на этаже без удобств не показывает ряд чипов', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const sixthFloorButton = wrapper.findAll('button').find((button) => button.text() === '6')
    await sixthFloorButton?.trigger('click')
    await nextTick()

    expect(wrapper.find('[aria-label="Удобства на схеме"]').exists()).toBe(false)
    expect(wrapper.find('[data-amenity]').exists()).toBe(false)
  })

  it('на этаже без выбранного вида выключает фильтр', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const chips = () => wrapper.findAll('[aria-label="Удобства на схеме"] button')
    const atmChip = () => chips().find((chip) => chip.text().trim() === 'Банкоматы')

    // На 4 этаже банкоматы есть, на 1 — нет.
    const fourthFloorButton = wrapper.findAll('button').find((button) => button.text() === '4')
    await fourthFloorButton?.trigger('click')
    await nextTick()
    await atmChip()?.trigger('click')
    await nextTick()

    expect(wrapper.findAll('[data-amenity="atm"]')).toHaveLength(5)

    const firstFloorButton = wrapper.findAll('button').find((button) => button.text() === '1')
    await firstFloorButton?.trigger('click')
    await nextTick()

    expect(chips().map((chip) => chip.text().trim())).toEqual([
      'Туалет',
      'Комната матери и ребёнка',
      'Вход и выходы',
    ])
    expect(chips().some((chip) => chip.attributes('aria-pressed') === 'true')).toBe(false)
    expect(wrapper.findAll('[data-amenity]')).toHaveLength(0)
  })

  it('на 2 этаже показывает банкомат Сбербанка у БАТИК', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const atmChip = wrapper
      .findAll('[aria-label="Удобства на схеме"] button')
      .find((chip) => chip.text().trim() === 'Банкоматы')
    await atmChip?.trigger('click')
    await nextTick()

    const marker = wrapper.find('[data-amenity="atm"]')

    expect(marker.exists()).toBe(true)
    expect(marker.attributes('aria-label')).toBe('Сбербанк')
    expect(wrapper.findAll('[data-amenity="atm"]')).toHaveLength(1)
  })

  it('переключает маркеры по чипу удобства', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const firstFloorButton = wrapper.findAll('button').find((button) => button.text() === '1')
    await firstFloorButton?.trigger('click')
    await nextTick()

    const entrances = wrapper
      .findAll('[aria-label="Удобства на схеме"] button')
      .find((chip) => chip.text().trim() === 'Вход и выходы')
    await entrances?.trigger('click')
    await nextTick()

    expect(wrapper.findAll('[data-amenity="toilet"]')).toHaveLength(0)
    expect(wrapper.findAll('[data-amenity="entrance"]')).toHaveLength(2)
  })

  it('подсвечивает выбранную точку и снимает подсветку по клику мимо', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const toiletChip = wrapper
      .findAll('[aria-label="Удобства на схеме"] button')
      .find((chip) => chip.text().trim() === 'Туалет')
    await toiletChip?.trigger('click')
    await nextTick()

    const toilet = wrapper.find('[data-amenity="toilet"]')

    await toilet.trigger('click')
    await nextTick()

    expect(toilet.attributes('data-active')).toBe('true')

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()

    expect(wrapper.find('[data-amenity][data-active]').exists()).toBe(false)
  })

  it('смена чипа удобства снимает подсветку точки', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const toiletChip = wrapper
      .findAll('[aria-label="Удобства на схеме"] button')
      .find((chip) => chip.text().trim() === 'Туалет')
    await toiletChip?.trigger('click')
    await nextTick()

    await wrapper.find('[data-amenity="toilet"]').trigger('click')
    await nextTick()

    const motherChildChip = wrapper
      .findAll('[aria-label="Удобства на схеме"] button')
      .find((chip) => chip.text().trim() === 'Комната матери и ребёнка')
    await motherChildChip?.trigger('click')
    await nextTick()

    expect(wrapper.find('[data-amenity][data-active]').exists()).toBe(false)
    expect(wrapper.findAll('[data-amenity="mother-child"]')).toHaveLength(1)
  })

  it('на паркинге даёт свой ряд чипов и точки лифтов', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const parkingTab = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === 'Схема парковки')
    await parkingTab?.trigger('click')
    await nextTick()

    const chips = () => wrapper.findAll('[aria-label="Удобства на схеме"] button')

    // Стартовый этаж паркинга — -4: зарядных мест на нём нет, чип не показываем.
    expect(chips().map((chip) => chip.text().trim())).toEqual(['Лифты'])
    expect(chips()[0]?.attributes('aria-pressed')).not.toBe('true')
    expect(wrapper.findAll('[data-amenity="elevator"]')).toHaveLength(0)

    const elevatorChip = chips()[0]
    await elevatorChip?.trigger('click')
    await nextTick()

    expect(wrapper.findAll('[data-amenity="elevator"]')).toHaveLength(3)

    const minus2 = wrapper.findAll('button').find((button) => button.text().trim() === '-2')
    await minus2?.trigger('click')
    await nextTick()

    expect(chips().map((chip) => chip.text().trim())).toEqual(['Лифты', 'Зарядные станции'])

    const chargingChip = chips()[1]
    await chargingChip?.trigger('click')
    await nextTick()

    expect(wrapper.findAll('[data-amenity="elevator"]')).toHaveLength(0)
    expect(wrapper.findAll('[data-amenity="charging"]')).toHaveLength(1)
  })

  it('возврат в режим ТРЦ сбрасывает фильтр удобств', async () => {
    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })

    const tab = (label: string) =>
      wrapper.findAll('button').find((button) => button.text().trim() === label)

    await tab('Схема парковки')?.trigger('click')
    await nextTick()
    await tab('Схема ТРЦ')?.trigger('click')
    await nextTick()

    const chips = wrapper.findAll('[aria-label="Удобства на схеме"] button')

    expect(chips.map((chip) => chip.text().trim())).toEqual([
      'Туалет',
      'Комната матери и ребёнка',
      'Банкоматы',
    ])
    expect(chips.some((chip) => chip.attributes('aria-pressed') === 'true')).toBe(false)
    expect(wrapper.find('[data-amenity]').exists()).toBe(false)
  })
})
