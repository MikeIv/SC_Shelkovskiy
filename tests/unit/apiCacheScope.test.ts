import { describe, expect, it } from 'vitest'
import { cacheScopeOf, DEFAULT_CACHE_SCOPE } from '../../server/utils/apiCacheScope'

/**
 * Скоуп кэша прокси: по нему ответы стенда и мок-API из e2e не смешиваются
 * в общем дисковом кэше `.nuxt/cache`.
 */
describe('cacheScopeOf', () => {
  it('приводит upstream стенда к сегменту ключа', () => {
    expect(cacheScopeOf('https://schelkovsky-backend-main.grandfs-develop.ru/api/v1')).toBe(
      'schelkovsky-backend-main-grandfs-develop-ru-api-v1',
    )
  })

  it('мок-API и стенд дают разные скоупы', () => {
    const stand = cacheScopeOf('https://stand.example/api/v1')
    const mock = cacheScopeOf('http://127.0.0.1:4788/api/v1')

    expect(stand).not.toBe(mock)
    expect(mock).toBe('127-0-0-1-4788-api-v1')
  })

  it('лишние слэши не меняют скоуп', () => {
    expect(cacheScopeOf('https://stand.example/api/v1/')).toBe(
      cacheScopeOf('https://stand.example/api/v1'),
    )
  })

  it('без upstream отдаёт общий скоуп', () => {
    expect(cacheScopeOf('')).toBe(DEFAULT_CACHE_SCOPE)
    expect(cacheScopeOf('   ')).toBe(DEFAULT_CACHE_SCOPE)
    expect(cacheScopeOf(undefined)).toBe(DEFAULT_CACHE_SCOPE)
  })
})
