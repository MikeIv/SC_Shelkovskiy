import type { HomeCinemaFilm } from '#shared/types/home'
import { buildCinemaFilmDetail } from '#shared/utils/buildCinemaFilmDetail'
import type { CinemaFilmDetail } from '#shared/types/cinemaDetail'
import { cinemaVenue } from '~/data/cinemaVenue'
import { homeCinemaItems } from '~/data/homeCinemaItems'

const demoDates = ['2026-12-03', '2026-12-04', '2026-12-05']

const demoExtras: Record<string, Partial<HomeCinemaFilm>> = {
  'kodeks-dante': {
    description:
      'Детектив расследует серию преступлений, связанных с древним кодексом, и сталкивается с тайнами прошлого, которые меняют ход расследования.',
    duration: '128 мин.',
    country: 'Россия',
    director: 'Никита Михалков',
    cast: 'Алексей Серебряков, Евгения Добровольская, Юрий Колокольников',
    sessions: ['12:40', '16:10', '19:30'],
    sessionGroups: [
      { label: '2D', times: ['12:40', '16:10', '19:30'] },
      { label: '3D', times: ['14:20', '21:00'] },
    ],
  },
  obsessiya: {
    description:
      'После переезда в новый дом семья начинает замечать странные события, которые постепенно раскрывают мрачную историю здания.',
    duration: '96 мин.',
    country: 'США',
    director: 'Джеймс Уан',
    cast: 'Вера Фармига, Патрик Уилсон, Стэнли Вон',
    sessions: ['11:00', '18:45', '22:10'],
    sessionGroups: [{ label: '2D', times: ['11:00', '18:45', '22:10'] }],
  },
  maykl: {
    description:
      'История становления кумира миллионов — от первых шагов на сцене до мирового триумфа, рассказанная через ключевые моменты его жизни.',
    duration: '112 мин.',
    country: 'США',
    director: 'Антуан Фукуа',
    cast: 'Джеймс Хейден, Джош Фридман, Энтони Маки',
    sessions: ['13:15', '17:50'],
    sessionGroups: [{ label: '2D', times: ['13:15', '17:50'] }],
  },
  'tri-bogatyrya': {
    description:
      'Богатыри снова в пути: новые испытания, верные друзья и неожиданные подвиги ждут героев в очередном приключении.',
    duration: '88 мин.',
    country: 'Россия',
    director: 'Дмитрий Поволоцкий',
    cast: 'Сергей Бурунов, Валентина Варнава, Александр Васильев',
    sessions: ['10:30', '14:00', '17:20'],
    sessionGroups: [{ label: '2D', times: ['10:30', '14:00', '17:20'] }],
  },
  'holop-3': {
    description:
      'Гриша возвращается в привычный мир, где снова приходится учиться уважению и ответственности — только на этот раз ставки выше.',
    duration: '104 мин.',
    country: 'Россия',
    director: 'Клим Шипенко',
    cast: 'Милош Бикович, Александра Бортич, Иван Красников',
    sessions: ['12:00', '15:40', '20:10'],
    sessionGroups: [
      { label: '2D', times: ['12:00', '15:40'] },
      {
        label: 'На языке оригинала, с субтитрами',
        times: ['20:10'],
      },
    ],
  },
}

/** Демо-детальная страница фильма для моков главной и каталога. */
export function getDemoCinemaFilmDetail(id: string): CinemaFilmDetail | null {
  const base = homeCinemaItems.find((item) => item.id === id)
  if (!base) return null

  const film = { ...base, ...demoExtras[id] }

  return buildCinemaFilmDetail(id, {
    items: [film],
    days: demoDates.map((date) => ({ date, items: [film] })),
    venue: cinemaVenue,
  })
}
