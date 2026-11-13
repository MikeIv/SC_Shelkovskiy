import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PageMediaText from '~/components/page/MediaText.vue'

describe('PageMediaText', () => {
  it('выводит HTML из CMS и отдаёт сторону картинки в разметку', async () => {
    const wrapper = await mountSuspended(PageMediaText, {
      props: {
        title: 'Станции заряда',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.webp',
        imagePosition: 'right',
      },
    })

    expect(wrapper.attributes('data-position')).toBe('right')
    expect(wrapper.find('h2').text()).toBe('Станции заряда')
    expect(wrapper.find('img').attributes('alt')).toBe('Станции заряда')
    expect(wrapper.find('p').text()).toBe('Зарядка на -2 этаже')
  })

  it('без заголовка оставляет картинку декоративной', async () => {
    const wrapper = await mountSuspended(PageMediaText, {
      props: {
        title: '',
        html: '<p>Текст</p>',
        image: '/images/parking/charge.webp',
        imagePosition: 'left',
      },
    })

    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('img').attributes('alt')).toBe('')
    expect(wrapper.attributes('data-position')).toBe('left')
  })
})
