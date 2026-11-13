import type { PageData } from '#shared/types/page'
import { awardsItems } from '~/data/awardsPage'

/** Заголовок страницы, пока ручка `/pages/responsibility` недоступна. */
export const responsibilityPageTitle = 'Социальная ответственность'

/**
 * Ответ `/pages/responsibility`, когда ручка пуста или недоступна: страница остаётся на моке,
 * а блок наград собирается из демо-списка `awardsPage`.
 */
export const responsibilityPageApi: PageData = {
  slug: 'responsibility',
  title: responsibilityPageTitle,
  seo: null,
  form: null,
  mapRoute: null,
  documents: [],
  scheme: null,
  mediaTexts: [],
  awards: {
    title: 'Награды и социальные активности',
    items: awardsItems.map((item) => ({ ...item })),
  },
}
