import type { ApiRequest, RawApiClient } from '#shared/api/request'
import { asApiRequest } from '#shared/api/request'
import { normalizeApiBaseUrl } from '#shared/utils/normalizeApiBaseUrl'
import type { ApiEvent } from './apiEvent'

/** Таймаут запроса API в прямом режиме: тот же, что у браузерного клиента (`useApi`). */
const DIRECT_TIMEOUT_MS = 10_000

/**
 * HTTP-клиент из Nitro к Laravel по публичной базе `public.apiBase`.
 *
 * Нужен там, где клиент ходит в API напрямую (абсолютный `public.apiBase`): на сборке
 * статики у серверных ручек нет приватной базы и Basic. Прокси-режим ходит через
 * `apiFetch`: там база и авторизация приватные. `Accept` обязателен в обоих режимах:
 * без него Laravel отвечает редиректом вместо ошибки.
 */
export function serverApi(event?: ApiEvent): ApiRequest {
  const config = event ? useRuntimeConfig(event) : useRuntimeConfig()

  const client = $fetch.create({
    baseURL: normalizeApiBaseUrl(config.public.apiBase),
    timeout: DIRECT_TIMEOUT_MS,
    headers: { Accept: 'application/json' },
    onResponseError(ctx) {
      if (import.meta.dev) console.error('[serverApi]', String(ctx.request), ctx.response.status)
    },
  })

  return asApiRequest(client as unknown as RawApiClient)
}
