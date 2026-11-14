import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { PageBenefitsBlock } from '#shared/types/page'
import ParkingSpecial from '~/components/parking/Special.vue'

const blocks: PageBenefitsBlock[] = [
  {
    title: 'Льготы',
    groups: [
      {
        title: 'Для многодетной семьи',
        description: '',
        rates: [
          { label: 'Первые 3 ч', value: 'Бесплатно' },
          { label: '4-й и каждый последующий', value: '100 руб./час' },
        ],
        notes: ['Валидация на стойке информации'],
      },
      {
        title: 'Для ветеранов ВОВ и инвалидов',
        description: '',
        rates: [{ label: 'В часы работы ТРЦ', value: 'Бесплатно' }],
        notes: ['Валидация при выезде'],
      },
    ],
  },
  {
    title: 'Специальные условия',
    groups: [
      {
        title: '',
        description: 'Для посетителей МФЦ действуют специальные условия:',
        rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
        notes: ['Валидация в World Class'],
      },
    ],
  },
]

describe('ParkingSpecial', () => {
  it('выводит несколько блоков benefits с группами, ставками и примечаниями', async () => {
    const wrapper = await mountSuspended(ParkingSpecial, {
      props: { blocks },
    })

    expect(wrapper.findAll('h2').map((heading) => heading.text())).toEqual([
      'Льготы',
      'Специальные условия',
    ])
    expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual([
      'Для многодетной семьи',
      'Для ветеранов ВОВ и инвалидов',
    ])
    expect(wrapper.text()).toContain('Для посетителей МФЦ действуют специальные условия:')
    expect(wrapper.text()).toContain('Валидация на стойке информации')
    expect(wrapper.text()).toContain('100 руб./час')
  })

  it('не выводит заголовок группы, если в CMS он null', async () => {
    const wrapper = await mountSuspended(ParkingSpecial, {
      props: {
        blocks: [
          {
            title: 'Специальные условия',
            groups: [
              {
                title: '',
                description: 'Описание группы',
                rates: [],
                notes: [],
              },
            ],
          },
        ],
      },
    })

    expect(wrapper.find('h3').exists()).toBe(false)
    expect(wrapper.text()).toContain('Описание группы')
  })
})
