import type { LayoutMenuImageKey } from '#shared/types/layout'

export interface SiteNavItem {
  readonly label: string
  readonly to: string
}

export interface MenuNavPrimaryItem extends SiteNavItem {
  /** Ключ кадра в `menu_images` из `GET /layout` (вкладка «Меню» в админке). */
  readonly menuImageKey: LayoutMenuImageKey
}

export const siteNavItems = [
  { label: 'Магазины', to: '/shops', menuImageKey: 'shops' },
  { label: 'Кафе и рестораны', to: '/cafes', menuImageKey: 'cafes' },
  { label: 'Услуги', to: '/services', menuImageKey: 'services' },
  { label: 'Спорт и развлечения', to: '/entertainment', menuImageKey: 'entertainment' },
  { label: 'Новости и акции', to: '/news', menuImageKey: 'news' },
  { label: 'Мероприятия', to: '/events', menuImageKey: 'events' },
] as const satisfies readonly MenuNavPrimaryItem[]

export const menuNavSecondary = [
  { label: 'О нас', to: '/about' },
  { label: 'Галерея', to: '/gallery' },
  { label: 'Парковка', to: '/parking' },
  { label: 'Программа лояльности', to: '/loyalty' },
  { label: 'Подарочные карты', to: '/gift-cards' },
  { label: 'Арендаторам', to: '/tenants' },
] as const satisfies readonly SiteNavItem[]

export type SiteNavPath = (typeof siteNavItems)[number]['to']

/** Полоска hover/active пунктов хедера (Figma 3149:37767, 3149:37937). */
export const siteNavUnderline = {
  '/shops': 'var(--fs-color-pink)',
  '/cafes': 'var(--fs-color-green)',
  '/services': 'var(--fs-color-orange)',
  '/entertainment': 'var(--fs-color-cyan)',
  '/news': 'var(--fs-color-coral)',
  '/events': 'var(--fs-color-blue)',
} as const satisfies Record<SiteNavPath, string>

/**
 * Сторона фонового орнамента на desktop: по умолчанию у разделов слева,
 * у перечисленных — справа (Figma 528:15024, 528:17460). Mob/tablet-кадры
 * этих же страниц держат орнамент слева, как весь каталог.
 */
export const siteNavPatternDesktopSide: Partial<Record<SiteNavPath, 'left' | 'right'>> = {
  '/news': 'right',
  '/events': 'right',
}

export function getSiteNavItem(path: SiteNavPath) {
  const item = siteNavItems.find((nav) => nav.to === path)

  if (!item) {
    throw new Error(`Unknown site nav path: ${path}`)
  }

  return item
}
