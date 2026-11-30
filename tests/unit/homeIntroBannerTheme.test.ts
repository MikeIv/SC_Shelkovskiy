import { describe, expect, it } from 'vitest'
import {
  headerVariantForIntroBanner,
  parseHomeIntroBannerTheme,
} from '#shared/utils/homeIntroBannerTheme'

describe('homeIntroBannerTheme', () => {
  it('светлый баннер — тёмная шапка, тёмный и смешанный — светлая', () => {
    expect(headerVariantForIntroBanner('light')).toBe('black')
    expect(headerVariantForIntroBanner('dark')).toBe('white')
    expect(headerVariantForIntroBanner('mix')).toBe('white')
    expect(headerVariantForIntroBanner(null)).toBe('white')
    expect(headerVariantForIntroBanner(undefined)).toBe('white')
  })

  it('парсит только light, dark и mix', () => {
    expect(parseHomeIntroBannerTheme('light')).toBe('light')
    expect(parseHomeIntroBannerTheme('dark')).toBe('dark')
    expect(parseHomeIntroBannerTheme('mix')).toBe('mix')
    expect(parseHomeIntroBannerTheme(null)).toBeUndefined()
    expect(parseHomeIntroBannerTheme('')).toBeUndefined()
    expect(parseHomeIntroBannerTheme('neon')).toBeUndefined()
  })
})
