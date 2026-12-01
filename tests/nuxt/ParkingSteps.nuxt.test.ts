import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ParkingSteps from '~/components/parking/Steps.vue'

const stepsBlock = {
  title: 'Дарим бесплатную парковку в ТРЦ «Щёлковский»',
  description: 'Парковка бесплатна до конца дня.',
  itemsTitle: 'Условия',
  items: [
    {
      number: '01',
      title: '',
      text: 'Совершите покупку на сумму от 10 000 рублей',
      image: '',
    },
    {
      number: '02',
      title: '',
      text: 'Предъявите чек и парковочную карту',
      image: '',
    },
  ],
}

describe('ParkingSteps', () => {
  it('выводит заголовок, условия и шаги', async () => {
    const wrapper = await mountSuspended(ParkingSteps, {
      props: stepsBlock,
    })

    expect(wrapper.find('h2').text()).toContain('Дарим бесплатную парковку')
    expect(wrapper.find('h3').text()).toBe('Условия')
    expect(wrapper.findAll('li')).toHaveLength(2)
    expect(wrapper.text()).toContain('01')
    expect(wrapper.text()).toContain('02')
    expect(wrapper.text()).toContain('10 000 рублей')
  })
})
