import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { CinemaPageProbe } from './support/CinemaPageProbe'

/**
 * Страница `/cinema` — каталог проката: месяц, лента дней из `days` и сетка фильмов
 * выбранного дня. Без расписания API остаётся сетка, без данных вообще — виджет Афиши.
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

const nextFilm = {
  ...film,
  id: '40250071',
  title: 'Голодные игры: Рассвет Жатвы',
  posterAlt: 'Постер фильма «Голодные игры: Рассвет Жатвы»',
}

const days = [
  { date: '2026-12-04', items: [film] },
  { date: '2026-12-05', items: [nextFilm] },
]

function cinemaResponse(extra: Record<string, unknown> = {}) {
  return { data: { cityId: '2', placeId: '125570', items: [film], days, ...extra } }
}

describe('pages/cinema', () => {
  it('с расписанием держит шапку, месяц, дни и фильмы первого дня', async () => {
    registerEndpoint('/api/cinema', () => cinemaResponse())

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain(film.title))

    expect(wrapper.find('h1').text()).toBe('Кино Окко Щелковский')
    expect(wrapper.text()).toContain('Главная')
    expect(wrapper.text()).toContain('Декабрь')

    const chips = wrapper.findAll('button[aria-pressed]')
    expect(chips).toHaveLength(2)
    expect(chips[0]?.attributes('aria-pressed')).toBe('true')
    expect(chips[0]?.attributes('aria-label')).toBe('Пт, 4 декабря')

    expect(wrapper.text()).not.toContain(nextFilm.title)
    /** Скелетон — только у запасного виджета Афиши. */
    expect(wrapper.find('[class*="skeleton"]').exists()).toBe(false)
  })

  it('переключает сетку на другой день', async () => {
    registerEndpoint('/api/cinema', () => cinemaResponse())

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain(film.title))

    const chips = wrapper.findAll('button[aria-pressed]')
    await chips[1]?.trigger('click')

    expect(chips[1]?.attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toContain(nextFilm.title)
    expect(wrapper.text()).not.toContain(film.title)
  })

  it('без `days` показывает сетку без переключателя дней', async () => {
    registerEndpoint('/api/cinema', () => cinemaResponse({ days: [] }))

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain(film.title))

    expect(wrapper.findAll('button[aria-pressed]')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('Декабрь')
  })

  it('пустой ответ API отдаёт заглушку вместо сетки', async () => {
    registerEndpoint('/api/cinema', () => cinemaResponse({ items: [], days: [] }))

    const wrapper = await mountSuspended(CinemaPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Расписание сеансов появится позже'))
    expect(wrapper.text()).not.toContain('Расписание кинотеатра')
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
