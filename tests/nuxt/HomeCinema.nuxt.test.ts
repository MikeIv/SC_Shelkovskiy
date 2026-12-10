import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HomeCinema from '~/components/home/Cinema.vue'
import { homeCinemaItems } from '~/data/homeCinemaItems'

/**
 * Раздел «Кино»: карточки из API, а пока данных нет — скелетон и сообщение
 * «Информация временно недоступна».
 *
 * Виджет Афиши на главной больше не подставляем: моки из API данными не считаем,
 * поэтому пустой прокат и сбой одинаково приводят к пустому состоянию.
 * Сеансы и цены на витрине не выводятся: расписание — задача отдельной страницы «Кино».
 */

describe('HomeCinema', () => {
  it('пока ответа нет — держит место скелетоном и ничего не обещает', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: [], isDemo: true, pending: true },
    })

    expect(wrapper.find('#home-cinema-title').text()).toBe('Кино')
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Информация временно недоступна')
    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(0)
  })

  it('без данных из API показывает сообщение вместо виджета Афиши', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: [], isDemo: true },
    })

    expect(wrapper.text()).toContain('Информация временно недоступна')
    expect(wrapper.find('iframe').exists()).toBe(false)
    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(0)
    /** Скелетон и лента живут только в своих состояниях. */
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(false)
    /** Смотреть нечего — ссылка на раздел не нужна. */
    expect(wrapper.text()).not.toContain('Смотреть все')
  })

  it('моки без доступа к API тоже не выдаются за данные', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems, isDemo: true },
    })

    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(0)
    expect(wrapper.text()).toContain('Информация временно недоступна')
  })

  it('с данными из API показывает ленту карточек', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems },
    })

    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(homeCinemaItems.length)
    expect(wrapper.text()).not.toContain('Информация временно недоступна')
    expect(wrapper.text()).not.toContain('Демо-данные')

    /** «Смотреть все» ведёт на страницу раздела, а не открывает виджет Афиши. */
    const showAll = wrapper.findAll('a').find((link) => link.attributes('href') === '/cinema')
    expect(showAll).toBeTruthy()
    expect(showAll?.text()).toContain('Смотреть все')
  })

  it('карточка по макету: без сеансов, цены и кнопки покупки', async () => {
    const [mock] = homeCinemaItems

    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: [{ ...mock!, sessions: ['22:45'] }] },
    })

    expect(wrapper.text()).not.toContain('22:45')
    expect(wrapper.text()).not.toContain('₽')
    expect(wrapper.text()).not.toContain('Купить билет')
    expect(wrapper.find('article button').exists()).toBe(false)
  })
})
