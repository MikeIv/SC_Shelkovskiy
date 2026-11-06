import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import HomeCinema from '~/components/home/Cinema.vue'
import { homeCinemaItems } from '~/data/homeCinemaItems'

/**
 * Раздел «Кино»: карточки из API или встроенное расписание Афиши, когда данных нет.
 *
 * Виджет поднимается только на клиенте и грузит SDK по сети, поэтому здесь проверяем
 * выбор ветки: с данными — лента карточек, без данных — контейнер виджета со скелетоном.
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
    /** В виджете все сеансы уже есть, отдельная ссылка вела бы в общий каталог. */
    expect(wrapper.text()).not.toContain('Смотреть все')
  })

  it('моки без доступа к API тоже уступают место виджету', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems, isDemo: true },
    })

    expect(wrapper.findAll('article')).toHaveLength(0)
  })

  it('с данными из API показывает ленту карточек', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems },
    })

    expect(wrapper.findAll('article')).toHaveLength(homeCinemaItems.length)
    expect(wrapper.text()).not.toContain('Демо-данные')
    expect(wrapper.text()).toContain('Смотреть все')
  })

  it('карточка без продажи показывает «Билеты скоро»', async () => {
    const wrapper = await mountSuspended(HomeCinema, {
      props: { items: homeCinemaItems },
    })

    expect(wrapper.text()).toContain('Билеты скоро')
  })

  it('в карточке показывает ближайший сеанс и цену с разрядами', async () => {
    const [mock] = homeCinemaItems
    const wrapper = await mountSuspended(HomeCinema, {
      props: {
        items: [{ ...mock!, sessionTime: '11:25', priceFrom: 1200 }],
      },
    })

    expect(wrapper.text()).toContain('11:25 · от 1 200 ₽')
  })
})
