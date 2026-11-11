import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { schemePage } from '~/data/schemePage'
import SchemeContent from '~/components/scheme/Content.vue'

const routeQuery = vi.hoisted(() => ({ value: {} as Record<string, string> }))

mockNuxtImport('useRoute', () => () => ({ query: routeQuery.value }))

const secondFloor = schemePage.mallFloors.find(
  (floor) => floor.id === schemePage.defaultMallFloorId,
)

function dialogOf(wrapper: Awaited<ReturnType<typeof mountSuspended>>): string {
  return wrapper.find('[role="dialog"]').text()
}

describe('SchemeContent', () => {
  beforeEach(() => {
    routeQuery.value = {}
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
    expect(dialogOf(wrapper)).toContain('Одежда')
  })

  it('неизвестный арендатор не открывает попап', async () => {
    routeQuery.value = { tenant: 'nope' }

    const wrapper = await mountSuspended(SchemeContent, { props: { content: schemePage } })
    await nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})
