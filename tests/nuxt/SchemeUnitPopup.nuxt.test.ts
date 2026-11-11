import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { SchemeUnitInfo } from '#shared/types/scheme'
import SchemeUnitPopup from '~/components/scheme/UnitPopup.vue'

const unit: SchemeUnitInfo = {
  id: 'f2-1',
  name: 'BEFREE',
  floorLabel: '2 этаж',
  status: 'open',
  category: 'Одежда',
  logoSrc: '/images/home/brands/befree.png',
  logoAlt: 'Befree',
  to: '/shops/befree',
}

describe('SchemeUnitPopup', () => {
  it('показывает название, этаж, категорию и логотип', async () => {
    const wrapper = await mountSuspended(SchemeUnitPopup, { props: { unit } })

    expect(wrapper.text()).toContain('BEFREE')
    expect(wrapper.text()).toContain('2 этаж')
    expect(wrapper.text()).toContain('Одежда')
    expect(wrapper.find('img').attributes('src')).toBe('/images/home/brands/befree.png')
  })

  it('ведёт на страницу арендатора и сообщает о закрытии', async () => {
    const wrapper = await mountSuspended(SchemeUnitPopup, { props: { unit } })

    expect(wrapper.find('a').attributes('href')).toBe('/shops/befree')

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('без страницы арендатора не показывает стрелку', async () => {
    const wrapper = await mountSuspended(SchemeUnitPopup, {
      props: { unit: { ...unit, to: undefined, category: undefined, logoSrc: undefined } },
    })

    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Одежда')
  })

  it('без логотипа выводит заглушку', async () => {
    const wrapper = await mountSuspended(SchemeUnitPopup, {
      props: { unit: { ...unit, logoSrc: undefined } },
    })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('BEFREE')
  })
})
