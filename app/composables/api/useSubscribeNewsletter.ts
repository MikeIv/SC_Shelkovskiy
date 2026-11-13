import { subscriptionMutation } from '#shared/api/mutations'
import type { SubscriptionPayload } from '#shared/types/forms'
import { useApiMutation } from '~/composables/useApi'

/**
 * Подписка на рассылку из футера: путь и тело задаёт контракт `subscriptionMutation`,
 * а режим (прокси Nitro или прямой Laravel) выбирает `public.apiBase`.
 */
export function useSubscribeNewsletter() {
  async function subscribe(payload: SubscriptionPayload): Promise<void> {
    await useApiMutation(subscriptionMutation, payload)
  }

  return { subscribe }
}
