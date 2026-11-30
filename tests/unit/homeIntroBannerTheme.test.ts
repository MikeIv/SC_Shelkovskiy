import { describe, expect, it } from 'vitest'
import {
  headerVariantForIntroBanner,
  parseHomeIntroBannerTheme,
} from '#shared/utils/homeIntroBannerTheme'

describe('homeIntroBannerTheme', () => {
  it('светлый баннер — тёмная шапка, тёмный — светлая', () => {
    expect(headerVariantForIntroBanner('light')).toBe('black')
    expect(headerVariantForIntroBanner('dark')).toBe('white')
    expect(headerVariantForIntroBanner(null)).toBe('white')
    expect(headerVariantForIntroBanner(undefined)).toBe('white')
  })

  it('парсит только light и dark', () => {
    expect(parseHomeIntroBannerTheme('light')).toBe('light')
    expect(parseHomeIntroBannerTheme('dark')).toBe('dark')
    expect(parseHomeIntroBannerTheme(null)).toBeUndefined()
    expect(parseHomeIntroBannerTheme('')).toBeUndefined()
    expect(parseHomeIntroBannerTheme('neon')).toBeUndefined()
  })
})
