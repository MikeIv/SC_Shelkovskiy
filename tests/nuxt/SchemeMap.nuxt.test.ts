import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { SchemeAmenityMarker, SchemeFloorPlan, SchemeUnit } from '#shared/types/scheme'
import SchemeMap from '~/components/scheme/Map.vue'

const unit: SchemeUnit = {
  id: 'f2-1',
  name: 'BEFREE',
  path: 'M0,0h10v10h-10Z',
  bbox: { x: 0, y: 0, width: 10, height: 10 },
  status: 'open',
}

const floor: SchemeFloorPlan = {
  id: '2',
  label: '2',
  width: 100,
  height: 50,
  backgroundSrc: '/images/scheme/floor-2.svg',
  backgroundAlt: 'Схема 2 этажа ТРЦ «Щёлковский»',
  units: [
    unit,
    {
      id: 'f2-2',
      name: 'Скоро открытие',
      path: 'M20,0h10v10h-10Z',
      bbox: { x: 20, y: 0, width: 10, height: 10 },
      status: 'coming-soon',
    },
  ],
}

const marker: SchemeAmenityMarker = {
  id: 'a2-toilet',
  code: 'toilet',
  x: 50,
  y: 25,
  label: 'Туалет',
  icon: 'local:toilet',
}

describe('SchemeMap', () => {
  it('рисует подложку и контуры помещений', async () => {
    const wrapper = await mountSuspended(SchemeMap, { props: { floor } })

    expect(wrapper.find('img').attributes('src')).toBe('/images/scheme/floor-2.svg')
    expect(wrapper.findAll('g[data-unit]')).toHaveLength(2)
    expect(wrapper.find('g[data-unit] path').attributes('d')).toBe(unit.path)
  })

  it('отдаёт выбранное помещение наружу', async () => {
    const wrapper = await mountSuspended(SchemeMap, { props: { floor } })

    await wrapper.find('g[data-unit]').trigger('click')

    expect(wrapper.emitted('select-unit')?.[0]).toEqual([unit])
  })

  it('помечает выбранное помещение и статус «скоро открытие»', async () => {
    const wrapper = await mountSuspended(SchemeMap, {
      props: { floor, highlightedUnitId: 'f2-1' },
    })

    const [first, second] = wrapper.findAll('g[data-unit]')

    expect(first?.attributes('data-active')).toBe('true')
    expect(second?.attributes('data-status')).toBe('coming-soon')
  })

  it('статичная схема выводится без кликабельных помещений', async () => {
    const wrapper = await mountSuspended(SchemeMap, {
      props: { floor: { ...floor, units: [] } },
    })

    expect(wrapper.findAll('g[data-unit]')).toHaveLength(0)
    expect(wrapper.find('img').exists()).toBe(true)
  })

  it('ставит маркеры удобств в координаты подложки', async () => {
    const wrapper = await mountSuspended(SchemeMap, {
      props: { floor, amenities: [marker] },
    })

    const element = wrapper.find('[data-amenity="toilet"]')

    expect(element.element.tagName).toBe('BUTTON')
    expect(element.attributes('aria-label')).toBe('Туалет')
    expect(element.attributes('aria-pressed')).toBe('false')
    expect(element.attributes('style')).toContain('left: 50%')
    expect(element.attributes('style')).toContain('top: 50%')
  })

  it('отдаёт выбранную точку наружу и подсвечивает её', async () => {
    const wrapper = await mountSuspended(SchemeMap, {
      props: { floor, amenities: [marker] },
    })

    await wrapper.find('[data-amenity="toilet"]').trigger('click')

    expect(wrapper.emitted('select-amenity')?.[0]).toEqual([marker])

    await wrapper.setProps({ selectedAmenityId: marker.id })

    const element = wrapper.find('[data-amenity="toilet"]')

    expect(element.attributes('data-active')).toBe('true')
    expect(element.attributes('aria-pressed')).toBe('true')
  })

  it('без удобств маркеров нет', async () => {
    const wrapper = await mountSuspended(SchemeMap, { props: { floor } })

    expect(wrapper.find('[data-amenity]').exists()).toBe(false)
  })
})
