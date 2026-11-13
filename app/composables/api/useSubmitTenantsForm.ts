import { adsMutation, leaseMutation } from '#shared/api/mutations'
import type { AdsFormPayload, LeaseFormPayload } from '#shared/types/forms'
import { useApiMutation } from '~/composables/useApi'

/**
 * Заявки со страницы арендаторов: у вкладок разные ручки (`lease` и `ads`), но одинаковый
 * транспорт — прокси Nitro или прямой Laravel по `public.apiBase`, как у остальных запросов.
 */
export function useSubmitTenantsForm() {
  async function submitLease(payload: LeaseFormPayload): Promise<void> {
    await useApiMutation(leaseMutation, payload)
  }

  async function submitAds(payload: AdsFormPayload): Promise<void> {
    await useApiMutation(adsMutation, payload)
  }

  return { submitLease, submitAds }
}
