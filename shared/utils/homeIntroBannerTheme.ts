import type { HomeIntroBannerTheme } from '#shared/types/home'

/** Тема слайда из админки → вариант шапки поверх баннера (инверсия контраста). */
export function headerVariantForIntroBanner(
  theme: HomeIntroBannerTheme | null | undefined,
): 'white' | 'black' {
  return theme === 'light' ? 'black' : 'white'
}

export function parseHomeIntroBannerTheme(value: unknown): HomeIntroBannerTheme | undefined {
  if (value === 'light' || value === 'dark') {
    return value
  }

  return undefined
}
