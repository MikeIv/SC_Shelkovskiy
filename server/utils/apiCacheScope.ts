import { normalizeApiBaseUrl } from '#shared/utils/normalizeApiBaseUrl'
import type { ApiEvent } from './apiEvent'

/**
 * Скоуп кэша прокси: ответы разных стендов не должны смешиваться.
 *
 * Кэш `defineCachedEventHandler` живёт на диске (`.nuxt/cache`), а e2e поднимает мок-API
 * и пишет в тот же каталог. Без стенда в ключе прогон с моками подменяет данные dev
 * и стенда на время TTL: на `/map` вместо арендаторов приходят пустые списки.
 */
export const DEFAULT_CACHE_SCOPE = 'upstream-local'

/** Хост и путь upstream в виде сегмента ключа: `stand-example-api-v1`. */
export function cacheScopeOf(upstream: unknown): string {
  const base = normalizeApiBaseUrl(upstream)

  if (!base) {
    return DEFAULT_CACHE_SCOPE
  }

  return base
    .replace(/^https?:\/\//, '')
    .replace(/[^0-9a-z]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

/** Скоуп для текущего запроса: upstream берём из приватного `runtimeConfig`. */
export function requestCacheScope(event: ApiEvent): string {
  try {
    return cacheScopeOf(useRuntimeConfig(event).apiUpstream)
  } catch {
    return DEFAULT_CACHE_SCOPE
  }
}
