import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import PageMediaText from '~/components/page/MediaText.vue'

describe('PageMediaText', () => {
  it('выводит HTML из CMS и отдаёт сторону картинки в разметку', async () => {
    const wrapper = await mountSuspended(PageMediaText, {
      props: {
        title: 'Станции заряда',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.jpg',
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
        image: '/images/parking/charge.jpg',
        imagePosition: 'left',
      },
    })

    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('img').attributes('alt')).toBe('')
    expect(wrapper.attributes('data-position')).toBe('left')
  })

  it('variant card: колонка внутри карточки', async () => {
    const wrapper = await mountSuspended(PageMediaText, {
      props: {
        title: 'Cтанции заряда для электромобилей',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.jpg',
        imagePosition: 'left',
        variant: 'card',
      },
    })

    expect(wrapper.attributes('data-variant')).toBe('card')
    const image = wrapper.find('img')
    const heading = wrapper.find('h2')
    expect(image.exists()).toBe(true)
    expect(heading.exists()).toBe(true)
    const media = image.element.parentElement
    const content = heading.element.parentElement
    expect(
      media && content && media.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(wrapper.find('h2').text()).toBe('Cтанции заряда для электромобилей')
  })
})
