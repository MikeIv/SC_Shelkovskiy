import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { PageSchemeLevel } from '#shared/types/page'
import ParkingScheme from '~/components/parking/Scheme.vue'

const levels: PageSchemeLevel[] = [
  { label: '-2', image: '/images/parking/floor-2.webp' },
  { label: '-3', image: '/images/parking/floor-3.webp' },
]

describe('ParkingScheme', () => {
  it('открывает нижний уровень и выводит заголовок с подписью из CMS', async () => {
    const wrapper = await mountSuspended(ParkingScheme, {
      props: { title: 'Схема парковки', caption: 'Зоны и колонны', levels },
    })

    expect(wrapper.find('h2').text()).toBe('Схема парковки')
    expect(wrapper.find('img').attributes('src')).toBe('/images/parking/floor-3.webp')

    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[1]?.attributes('aria-pressed')).toBe('true')
  })

  it('переключает схему уровня', async () => {
    const wrapper = await mountSuspended(ParkingScheme, {
      props: { title: 'Схема парковки', caption: '', levels },
    })

    await wrapper.find('button').trigger('click')

    expect(wrapper.find('img').attributes('src')).toBe('/images/parking/floor-2.webp')
    expect(wrapper.find('img').attributes('alt')).toBe('Схема парковки, этаж -2')
  })

  it('без заголовка не выводит h2, а один уровень — без переключателя', async () => {
    const wrapper = await mountSuspended(ParkingScheme, {
      props: {
        title: '',
        caption: '',
        levels: [{ label: '-2', image: '/images/parking/map.webp' }],
      },
    })

    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.findAll('button')).toHaveLength(0)
    expect(wrapper.find('img').attributes('src')).toBe('/images/parking/map.webp')
  })
})
