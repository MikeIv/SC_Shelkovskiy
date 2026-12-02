import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import GiftCardsFaq from '~/components/giftCards/Faq.vue'

const firstItem = {
  id: 'gift-faq-0',
  question: 'Срок действия карты?',
  answer: '<p>Указан на лицевой стороне</p>',
}
const secondItem = {
  id: 'gift-faq-1',
  question: 'Кто может использовать карту?',
  answer: '<p>Карта не именная</p><p>Пин-код 1111</p>',
}
const thirdItem = {
  id: 'gift-faq-2',
  question: 'Как узнать баланс?',
  answer: '<p>В онлайн-кабинете банка</p>',
}
const items = [firstItem, secondItem, thirdItem]

describe('GiftCardsFaq', () => {
  it('по умолчанию раскрывает второй вопрос и рендерит HTML ответа элементом', async () => {
    const wrapper = await mountSuspended(GiftCardsFaq, {
      props: { title: 'Ответы на вопросы', items, defaultOpenId: secondItem.id },
    })

    expect(wrapper.findAll('button')).toHaveLength(3)
    expect(wrapper.get(`button[aria-controls="${firstItem.id}"]`).attributes('aria-expanded')).toBe(
      'false',
    )
    const secondTrigger = wrapper.get(`button[aria-controls="${secondItem.id}"]`)
    expect(secondTrigger.attributes('aria-expanded')).toBe('true')

    /** Панель — тот же id, что у `aria-controls`: второй ответ виден, остальные скрыты. */
    expect(wrapper.get(`#${secondItem.id}`).element.hasAttribute('hidden')).toBe(false)
    expect(wrapper.get(`#${firstItem.id}`).element.hasAttribute('hidden')).toBe(true)
    expect(wrapper.get(`#${thirdItem.id}`).element.hasAttribute('hidden')).toBe(true)

    const paragraphs = wrapper.get(`#${secondItem.id}`).findAll('p')
    expect(paragraphs).toHaveLength(2)
    expect(paragraphs[0]?.text()).toBe('Карта не именная')
    expect(paragraphs[1]?.text()).toBe('Пин-код 1111')
  })

  it('клик по другому вопросу переключает панели, повторный клик закрывает', async () => {
    const wrapper = await mountSuspended(GiftCardsFaq, {
      props: { title: 'Ответы на вопросы', items, defaultOpenId: secondItem.id },
    })

    const thirdTrigger = wrapper.get(`button[aria-controls="${thirdItem.id}"]`)
    await thirdTrigger.trigger('click')

    expect(wrapper.findAll('button').map((button) => button.attributes('aria-expanded'))).toEqual([
      'false',
      'false',
      'true',
    ])
    expect(wrapper.get(`#${secondItem.id}`).element.hasAttribute('hidden')).toBe(true)
    expect(wrapper.get(`#${thirdItem.id}`).element.hasAttribute('hidden')).toBe(false)

    await thirdTrigger.trigger('click')

    expect(thirdTrigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get(`#${thirdItem.id}`).element.hasAttribute('hidden')).toBe(true)
  })

  it('при одном вопросе раскрывает первый', async () => {
    const wrapper = await mountSuspended(GiftCardsFaq, {
      props: { title: 'Ответы на вопросы', items: [firstItem] },
    })

    expect(wrapper.findAll('button')).toHaveLength(1)
    const trigger = wrapper.get(`button[aria-controls="${firstItem.id}"]`)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get(`#${firstItem.id} p`).text()).toBe('Указан на лицевой стороне')
  })
})
