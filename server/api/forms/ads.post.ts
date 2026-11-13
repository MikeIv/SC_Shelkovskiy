import { adsMutation } from '#shared/api/mutations'
import { defineApiMutationProxy } from '../../utils/apiMutationProxy'

/** Прокси `POST /api/v1/forms/ads` → Laravel по контракту `adsMutation`. */
export default defineApiMutationProxy(adsMutation)
