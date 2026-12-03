import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { CinemaPageProbe } from './support/CinemaPageProbe'

/**
 * Страница `/cinema` — заготовка раздела: шапка и крошки на месте, расписание из `days`
 * появится отдельной задачей. Пока карточек нет, страница отдаёт встроенное расписание Афиши.
 */

const film = {
  id: '28309',
  title: 'Сумерки. Сага. Новолуние',
  genres: 'Триллер, Фэнтези, Фильмы',
  posterSrc: 'https://kassa.rambler.ru/poster.jpg',
  posterAlt: 'Постер фильма «Сумерки. Сага. Новолуние»',
  ageRating: '18+',
  sessions: ['18:00', '21:15'],
}

describe('pages/cinema', () => {
  it('с данными API держит шапку и крошки, а виджет Афиши не поднимает', async () => {
    registerEndpoint('/api/cinema', () => ({
      data: { cityId: '2', placeId: '125570', items: [film], days: [] },
    }))

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Расписание сеансов появится позже'))

    expect(wrapper.find('h1').text()).toBe('Кино')
    expect(wrapper.text()).toContain('Главная')
    /** Скелетон виджета — только у запасного варианта. */
    expect(wrapper.find('[class*="skeleton"]').exists()).toBe(false)
  })

  it('без данных API отдаёт расписание Афиши как запасной вариант', async () => {
    registerEndpoint('/api/cinema', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Расписание кинотеатра'))

    expect(wrapper.text()).not.toContain('Расписание сеансов появится позже')
    expect(wrapper.find('h2#cinema-widget-title').exists()).toBe(true)
    /** Скелетон занимает место iframe до готовности SDK. */
    expect(wrapper.find('[class*="skeleton"]').exists()).toBe(true)
  })
})
