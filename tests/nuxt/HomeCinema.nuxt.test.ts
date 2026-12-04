import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HomeCinema from '~/components/home/Cinema.vue'
import { homeCinemaItems } from '~/data/homeCinemaItems'

/**
 * Раздел «Кино»: карточки из API или встроенное расписание Афиши, когда данных нет.
 *
 * Виджет поднимается только на клиенте и грузит SDK по сети, поэтому здесь проверяем
 * выбор ветки: с данными — лента карточек, без данных — контейнер виджета со скелетоном.
 * Сеансы и цены на витрине не выводятся: расписание — задача отдельной страницы «Кино».
 */

describe('HomeCinema', () => {
  it('без данных из API подставляет расписание Афиши вместо заглушек', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: [], isDemo: true },
    })

    expect(wrapper.find('#home-cinema-title').text()).toBe('Кино')
    expect(wrapper.findAll('article')).toHaveLength(0)
    /** Скелетон занимает место iframe до готовности SDK. */
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)
    /** Ярлык «Демо-данные» — только у карточек-заглушек, у виджета данные настоящие. */
    expect(wrapper.text()).not.toContain('Демо-данные')
    /** Виджет сам показывает все сеансы — отдельная ссылка «Смотреть все» не нужна. */
    expect(wrapper.text()).not.toContain('Смотреть все')
  })

  it('моки без доступа к API тоже уступают место виджету', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems, isDemo: true },
    })

    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(0)
  })

  it('с данными из API показывает ленту карточек', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems },
    })

    expect(wrapper.findAll('a[href^="/cinema/"]')).toHaveLength(homeCinemaItems.length)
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
