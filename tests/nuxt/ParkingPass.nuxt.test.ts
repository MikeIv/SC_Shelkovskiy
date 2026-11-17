import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { PageTariffItem } from '#shared/types/page'
import ParkingPass from '~/components/parking/Pass.vue'

const items: PageTariffItem[] = [
  { label: 'Автомобили', price: '15 000', unit: 'руб./месяц', image: '' },
  { label: 'Мотоциклы', price: '8 000', unit: 'руб./месяц', image: '/images/parking/custom.webp' },
]

describe('ParkingPass', () => {
  it('выводит заголовок, описание, абонементы и примечание из CMS', async () => {
    const wrapper = await mountSuspended(ParkingPass, {
      props: {
        title: 'Абонемент на парковку',
        description: 'Новые условия с 1 февраля',
        note: '<p>Обращайтесь на стойку информации или по телефону +7 (495) 677-44-44</p>',
        items,
      },
    })

    expect(wrapper.find('h2').text()).toBe('Абонемент на парковку')
    expect(wrapper.text()).toContain('Новые условия с 1 февраля')
    expect(wrapper.text()).toContain('15 000')
    expect(wrapper.text()).toContain('8 000')
    expect(wrapper.text()).toContain('по телефону +7 (495) 677-44-44')
  })

  it('берёт картинку из CMS, а без неё — текущую картинку дизайна', async () => {
    const wrapper = await mountSuspended(ParkingPass, {
      props: {
        title: 'Абонемент',
        description: '',
        note: '',
        items,
      },
    })

    const cards = wrapper.findAll('article')
    expect(cards[0]?.attributes('data-variant')).toBe('car')
    expect(cards[0]?.attributes('data-media')).toBe('design')
    expect(cards[1]?.attributes('data-variant')).toBe('motorcycle')
    expect(cards[1]?.attributes('data-media')).toBe('cms')

    const images = wrapper.findAll('img')
    expect(images).toHaveLength(2)
    expect(images[0]?.attributes('src')).toBe('/images/parking/car.webp')
    expect(images[1]?.attributes('src')).toBe('/images/parking/custom.webp')
  })

  it('не выводит примечание и картинку, если их нет', async () => {
    const wrapper = await mountSuspended(ParkingPass, {
      props: {
        title: 'Абонемент',
        description: '',
        note: '',
        items: [{ label: 'Прочее', price: '1 000', unit: 'руб./месяц', image: '' }],
      },
    })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Обращайтесь')
  })
})
