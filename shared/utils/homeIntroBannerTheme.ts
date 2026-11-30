import type { HomeIntroBannerTheme } from '#shared/types/home'

/**
 * Тема слайда из админки → вариант шапки поверх баннера (инверсия контраста):
 * светлый кадр — чёрная шапка, тёмный и смешанный — белая.
 */
export function headerVariantForIntroBanner(
  theme: HomeIntroBannerTheme | null | undefined,
): 'white' | 'black' {
  return theme === 'light' ? 'black' : 'white'
}

export function parseHomeIntroBannerTheme(value: unknown): HomeIntroBannerTheme | undefined {
  if (value === 'light' || value === 'dark' || value === 'mix') {
    return value
  }

  return undefined
}
